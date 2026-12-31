// Android-only, disposable QA. Every account and image in this test is synthetic.
import { writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

export const photoProbe = '(' + function () {
  if (location.origin !== 'http://127.0.0.1:8765') return;
  const originalFetch = window.fetch;
  window.__kmwPhotoUploads = [];
  window.fetch = async function (input, init) {
    const source = input instanceof Request ? input.url : String(input);
    const url = new URL(source, location.href);
    const method = init?.method || (input instanceof Request ? input.method : 'GET');
    if (url.hostname === 'family.invalid' && method === 'POST'
        && url.pathname.startsWith('/storage/v1/object/child-artworks/')) {
      const request = new Request(input instanceof Request ? input.clone() : input, init);
      const contentType = request.headers.get('Content-Type') || '';
      const upload = contentType.startsWith('multipart/form-data')
        ? [...(await request.formData()).values()].find(item => item instanceof Blob)
        : await request.blob();
      if (!upload) throw new Error('Missing fixture upload body');
      const bytes = new Uint8Array(await upload.arrayBuffer());
      const jpeg = bytes[0] === 255 && bytes[1] === 216;
      let app1 = false;
      if (jpeg) {
        for (let offset = 2; offset + 3 < bytes.length;) {
          if (bytes[offset] !== 255) break;
          const marker = bytes[offset + 1];
          if (marker === 218 || marker === 217) break;
          if (marker === 225) app1 = true;
          const length = bytes[offset + 2] * 256 + bytes[offset + 3];
          if (length < 2) throw new Error('Invalid JPEG segment in fixture upload');
          offset += length + 2;
        }
      }
      window.__kmwPhotoUploads.push({
        jpeg,
        app1,
        type: upload.type,
        size: bytes.length
      });
    }
    return originalFetch.call(this, input, init);
  };
}.toString() + ')()';

function addGpsExif(jpeg) {
  // APP1 header with synthetically chosen GPS values in a TIFF GPS IFD.
  const exif = Buffer.alloc(128);
  exif.write('II', 0);
  exif.writeUInt16LE(42, 2);
  exif.writeUInt32LE(8, 4);
  exif.writeUInt16LE(1, 8);
  exif.writeUInt16LE(0x8825, 10);
  exif.writeUInt16LE(4, 12);
  exif.writeUInt32LE(1, 14);
  exif.writeUInt32LE(26, 18);
  exif.writeUInt16LE(4, 26);
  for (const [offset, tag, type, count, value] of [
    [28, 1, 2, 2, 78],
    [40, 2, 5, 3, 80],
    [52, 3, 2, 2, 69],
    [64, 4, 5, 3, 104]
  ]) {
    exif.writeUInt16LE(tag, offset);
    exif.writeUInt16LE(type, offset + 2);
    exif.writeUInt32LE(count, offset + 4);
    exif.writeUInt32LE(value, offset + 8);
  }
  for (const [offset, number] of [[80, 12], [88, 34], [96, 56], [104, 45], [112, 6], [120, 7]]) {
    exif.writeUInt32LE(number, offset);
    exif.writeUInt32LE(1, offset + 4);
  }
  const payload = Buffer.concat([Buffer.from('Exif\0\0'), exif]);
  const marker = Buffer.from([255, 225, 0, 0]);
  marker.writeUInt16BE(payload.length + 2, 2);
  return Buffer.concat([jpeg.subarray(0, 2), marker, payload, jpeg.subarray(2)]);
}

export async function runPhotoQa({
  adb, shell, screen, js, wait, click, section, go, check, test, submit,
  child, enableLogin, fixtureCounts
}) {
  await test('Préparer la session parent fictive et la galerie privée', async () => {
    await go('/Connexion.dc.html');
    await wait('window.KM_CONFIG?.supabaseUrl==="https://family.invalid" && !!window.KMAuth');
    enableLogin();
    await submit();
    await wait('visible($("[data-type=child]"))', 30);
    await click('[data-type=child]');
    await section('workshop', false);
    await wait('$("#scanChild")?.value===' + JSON.stringify(child), 30);
    const base64 = await js('(()=>{const canvas=d.createElement("canvas");canvas.width=80;canvas.height=48;const ctx=canvas.getContext("2d");ctx.fillStyle="#ffc0cb";ctx.fillRect(0,0,80,48);ctx.fillStyle="#664488";ctx.fillRect(12,10,42,26);return canvas.toDataURL("image/jpeg",.92).split(",")[1];})()');
    const original = addGpsExif(Buffer.from(base64, 'base64'));
    check(original.indexOf(Buffer.from('Exif\0\0')) === 6 && original.readUInt16LE(22) === 0x8825,
          'Le fichier de départ doit contenir l’EXIF GPS de test');
    for (const name of ['KMW-photo-valide.jpg','KMW-photo-echec.jpg']) {
      const local = '/tmp/' + name;
      const remote = '/sdcard/Download/' + name;
      writeFileSync(local, original);
      adb('push', local, remote);
      shell('am','broadcast','-a','android.intent.action.MEDIA_SCANNER_SCAN_FILE','-d','file://' + remote);
    }
  });

  async function pick(name) {
    await click('#scanFile');
    let bounds;
    for (let attempt = 0; attempt < 12; attempt++) {
      await sleep(900);
      try {
        shell('rm','-f','/sdcard/kmw-photo-list.xml');
        shell('uiautomator','dump','/sdcard/kmw-photo-list.xml');
        const tree = shell('cat','/sdcard/kmw-photo-list.xml');
        const item = (tree.match(/<node\b[^>]+>/g) || []).find(node =>
          /documentsui|photopicker|media/i.test(node) &&
          node.includes(name)
        );
        bounds = item?.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
        if (bounds) break;
      } catch {}
    }
    check(bounds, 'Le sélecteur natif ne montre pas ' + name);
    shell('input','tap',Math.round((+bounds[1] + +bounds[3])/2),Math.round((+bounds[2] + +bounds[4])/2));
  }

  await test('Sélecteur Android, JPEG réencodé et téléversement sans EXIF GPS', async () => {
    await click('#openScan');
    await wait('visible($("#scanModal"))');
    await pick('KMW-photo-valide.jpg');
    await wait('$("#scanFile").files[0]?.name==="KMW-photo-valide.jpg" && !$("#saveScan").disabled && !!$("#scanZone img")', 20);
    await click('#saveScan');
    await wait('$("#scanModal").hidden && d.defaultView.__kmwPhotoUploads?.length===1', 22);
    const [upload] = await js('d.defaultView.__kmwPhotoUploads');
    check(upload.jpeg && upload.type === 'image/jpeg' && upload.size > 200 && !upload.app1,
          'Le JPEG envoyé contient encore un segment APP1');
    const {uploads, inserts} = fixtureCounts();
    check(uploads === 1 && inserts === 1, 'Une image et une entrée galerie étaient attendues');
    writeFileSync('results/photo-upload.json', JSON.stringify({sourceExifGps:true, upload, uploads, inserts}, null, 2));
    screen('photo-enregistree');
  });

  await test('Échec de préparation Android après un aperçu valide, aucun nouvel envoi', async () => {
    await click('#openScan');
    await pick('KMW-photo-valide.jpg');
    await wait('!$("#saveScan").disabled && !!$("#scanZone img")', 18);
    await js('(d.defaultView.createImageBitmap=async()=>{throw new Error("Échec synthétique du décodage");},true)');
    await pick('KMW-photo-echec.jpg');
    await wait('$("#saveScan").disabled && !$("#scanFile").files.length && !$("#scanZone img") && $("#scanMessage").textContent.includes("préparée")', 20);
    // Exercise the submit guard as well as the disabled Android UI button.
    await js('$("#scanForm").dispatchEvent(new d.defaultView.Event("submit",{bubbles:true,cancelable:true}))');
    await sleep(1000);
    const {uploads, inserts} = fixtureCounts();
    check(uploads === 1 && inserts === 1 && await js('d.defaultView.__kmwPhotoUploads?.length===1'),
          'Un ancien aperçu ou le fichier d’origine est parti après l’échec');
    screen('photo-refusee');
  });
}
