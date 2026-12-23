import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');

test('Aya audio statistics with fictional families', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
  const [parent, other, admin, support, inactive, first, second] = [1,2,3,4,5,6,7].map(id);
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create function auth.jwt() returns jsonb language sql as
      $$ select current_setting('request.jwt.claims',true)::jsonb $$;
    create function auth.uid() returns uuid language sql as
      $$ select (auth.jwt()->>'sub')::uuid $$;
    create table public.profiles(id uuid primary key, role text, is_active boolean);
    create table public.child_profiles(id uuid primary key, parent_id uuid references public.profiles on delete cascade);
    create function public.is_admin() returns boolean language sql as $$
      select exists(select from public.profiles where id=auth.uid() and role='admin' and is_active)
        and auth.jwt()->>'aal' = 'aal2' $$;
    create function public.get_family_subscription() returns table(status text, current_period_end timestamptz)
      language sql as $$ select 'active'::text, now()+interval '1 day' where auth.uid()='${other}' $$;
    create schema cron;
    create table cron.jobs (name text, schedule text, command text);
    create function cron.schedule(text,text,text) returns void language sql as
      $$insert into cron.jobs values ($1,$2,$3)$$;
    insert into public.profiles values ('${parent}','parent',true),('${other}','parent',true),
      ('${admin}','admin',true),('${support}','support',true),('${inactive}','parent',false);
    insert into public.child_profiles values ('${first}','${parent}'),('${second}','${parent}');
  `);
  const sql = await readFile(new URL('../supabase/migrations/20261223215500_story_listening.sql',import.meta.url),'utf8');
  await db.exec(sql);
  async function login(sub, aal='aal1') {
    await db.exec('reset role');
    await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub,aal})]);
    await db.exec(sub ? 'set role authenticated' : 'set role anon');
  }
  async function report(days=7) {
    return (await db.query('select public.admin_story_stats($1) as data',[days])).rows[0].data;
  }
  function record(play, episode='mystere-1', child=null, seconds=3, event='progress', covered=seconds) {
    return db.query('select public.track_story_listening($1,$2,$3,$4,$5,$6,$7)',
      [episode,child,id(play),seconds,seconds ? 100 : 0,covered,event]);
  }
  await t.test('no guest access, no direct data, aggregate reports only with admin MFA',async()=>{
    await login(null);
    await assert.rejects(record(1),/permission denied/);
    await assert.rejects(report(),/permission denied/);
    for(const [who,level] of [[parent,'aal2'],[support,'aal2'],[admin,'aal1']]) {
      await login(who,level);
      await assert.rejects(report(),/Administration/);
      await assert.rejects(db.query('select * from story_metrics.sessions'),/permission denied/);
    }
    await login(admin,'aal2');
    await assert.rejects(report(365),/Période/);
    const empty=await report();
    assert.equal(empty.total.listeners,0);
    assert.equal(empty.total.avg_seconds,null);
    assert.deepEqual(empty.episodes,[]);
  });
  await t.test('ignore staff, foreign profiles, disabled accounts, invalid and unauthorized events',async()=>{
    for(const who of [admin,support,inactive]) { await login(who); await record(2); }
    await login(other); await record(3,'ines',first);
    await login(parent);
    await record(4,'unknown'); await record(5,'ines',null,2); await record(6,'mystere-4');
    await record(7,'mystere-4',null,0,'opened'); await record(8,'ines',null,0,'blocked');
    await record(9,'ines',null,30,'ended',100);
    await login(admin,'aal2'); assert.deepEqual((await report()).episodes,[]);
  });
  await t.test('one playback across retries, reordered samples and resume, unique profiles across episodes',async()=>{
    await login(parent);
    await record(11,'mystere-1',first); await record(11,'mystere-1',first,95,'ended');
    await record(11,'mystere-1',first,30); await record(11,'mystere-1',first,95,'ended');
    await record(11,'mystere-2',second,100,'ended');
    await record(12,'mystere-1',first,10); await record(13,'mystere-2',first,100,'ended',55);
    await record(14,'ines',second,15); await record(15,'ines',null,30);
    await login(admin,'aal2');
    const data=await report(1);
    assert.deepEqual(data.total,{listeners:3,plays:5,avg_seconds:50,completed:1,
      premium_reached:0,premium_blocked:0,premium_listeners:0});
    assert.equal(data.episodes.find(row=>row.episode==='mystere-1').listeners,1);
    assert.equal(data.episodes.find(row=>row.episode==='ines').listeners,2);
    assert(!JSON.stringify(data).includes('00000000-'));
  });
  await t.test('a locked offer and an opening never count as audio, premium reach spans episodes',async()=>{
    await login(parent);
    await record(20,'mystere-4',first,0,'blocked'); await record(21,'mystere-5',first,0,'blocked');
    await login(other);
    await record(22,'mystere-4',null,0,'opened'); await record(23,'mystere-4',null,90,'ended');
    await record(24,'mystere-5',null,0,'blocked');
    await login(admin,'aal2');
    const data=await report(30);
    assert.deepEqual(data.total,{listeners:4,plays:6,avg_seconds:56.7,completed:2,
      premium_reached:2,premium_blocked:1,premium_listeners:1});
    assert.equal(data.episodes.find(row=>row.episode==='mystere-5').plays,0);
  });
  await t.test('Paris calendar, limited retention and cascading removal with profiles',async()=>{
    await db.exec(`reset role;
      update story_metrics.sessions set started_on=started_on-7 where play_id='${id(11)}';
      update story_metrics.sessions set started_on=started_on-90 where play_id='${id(12)}';`);
    await login(admin,'aal2');
    assert.equal((await report(7)).total.plays,4);
    assert.equal((await report(90)).total.plays,5);
    await db.exec('reset role');
    await db.exec((await db.query('select command from cron.jobs')).rows[0].command);
    assert.equal((await db.query('select count(*)::int n from story_metrics.sessions')).rows[0].n,8);
    await db.query('delete from public.child_profiles where id=$1',[first]);
    await db.query('delete from public.profiles where id=$1',[other]);
    await login(admin,'aal2');
    const data=await report(90);
    assert.equal(data.total.plays,2); assert.equal(data.total.premium_reached,0);
  });
});
