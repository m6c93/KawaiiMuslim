'use strict';

const {createDecipheriv} = require('node:crypto');
const {readFile} = require('node:fs/promises');
const {join} = require('node:path');

// Same public project and family permissions as mimi-family.js. Database reads
// always run as the signed-in user, never with an elevated database role.
const project = 'https://pasgxojzybmvbjhuokkk.supabase.co';
const publicKey = 'sb_publishable_JfiHxlqfI8pXr4Emho4vOw_QBePfSHm';

async function familyAccess(token) {
  const headers = {authorization: token, apikey: publicKey, accept: 'application/json'};
  const signal = AbortSignal.timeout(7000);
  const identity = await fetch(project + '/auth/v1/user', {headers, signal});
  if ([401, 403].includes(identity.status)) return 401;
  if (!identity.ok) return 503;
  const {id} = await identity.json();
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return 401;
  const [profileReply, familyReply] = await Promise.all([
    fetch(project + '/rest/v1/profiles?select=is_active,role&id=eq.' + encodeURIComponent(id), {headers, signal}),
    fetch(project + '/rest/v1/rpc/get_family_subscription', {
      method: 'POST', headers: {...headers, 'content-type': 'application/json'}, body: '{}', signal
    })
  ]);
  if (!profileReply.ok || !familyReply.ok) return 503;
  const [profiles, rows] = await Promise.all([profileReply.json(), familyReply.json()]);
  const profile = profiles?.[0];
  if (profile?.is_active !== true) return 403;
  if (['admin', 'support', 'content_admin'].includes(profile.role)) return 200;
  const family = Array.isArray(rows) ? rows[0] : rows;
  if (!['active', 'trialing', 'past_due'].includes(family?.status)) return 403;
  return family.current_period_end == null || Date.parse(family.current_period_end) > Date.now() ? 200 : 403;
}

// Media layout: 12-byte IV, ciphertext, 16-byte GCM tag. Bind every asset to
// its episode and format so swapping two valid files cannot serve the wrong one.
async function readMedia(name) {
  const key = name.startsWith('photo-') ? process.env.STORY_PHOTO_MEDIA_KEY : name.startsWith('nuit-') ? process.env.STORY_NUIT_MEDIA_KEY : process.env.STORY_MEDIA_KEY;
  if (!/^[a-f0-9]{64}$/i.test(key || '')) throw new Error('Story key unavailable');
  const file = join(process.cwd(), 'applications/kawaii-muslim-story/media', name + '.bin');
  const data = await readFile(file);
  if (data.length <= 28) throw new Error('Story unavailable');
  const decipher = createDecipheriv('aes-256-gcm', Buffer.from(key, 'hex'), data.subarray(0, 12));
  decipher.setAAD(Buffer.from('story/v1/' + name));
  decipher.setAuthTag(data.subarray(-16));
  return Buffer.concat([decipher.update(data.subarray(12, -16)), decipher.final()]);
}

module.exports = async function story(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Vary', 'Authorization');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const deny = status => res.status(status).json({
    access: status === 401 ? 'signin' : status === 403 ? 'subscribe' : 'unavailable'
  });
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return deny(405);
  }
  const {episode, audio, serie} = req.query || {};
  const night = serie === 'nuit' || serie === 'photo';
  if (serie !== undefined && !night && serie !== 'mystere') return deny(404);
  const familyEpisodes = night ? ['4', '5', '6'] : ['4', '5'];
  if (!familyEpisodes.includes(episode) || (audio !== undefined && audio !== '1')) return deny(404);
  const token = req.headers.authorization;
  if (typeof token !== 'string' || !/^Bearer [\w.-]{1,8192}$/.test(token)) return deny(401);
  try {
    const status = await familyAccess(token);
    if (status !== 200) return deny(status);
    const data = await readMedia((night ? serie+'-' : '') + episode + (audio ? '.m4a' : '.json'));
    if (!audio) return res.status(200).json(JSON.parse(data.toString('utf8')));
    res.setHeader('Content-Type', 'audio/mp4');
    return res.status(200).send(data);
  } catch {
    return deny(503);
  }
};
