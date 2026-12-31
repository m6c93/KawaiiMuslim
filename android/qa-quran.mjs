// Disposable Android WebView QA using synthetic profiles and the loopback site.
import { writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

export async function runQuranQa({
  js, wait, click, go, check, test, submit, screen, child, sibling,
  enableLogin, fixtureCounts
}) {
  const selector = (attribute, value) => `[${attribute}="${value}"]`;
  const el = value => `$(${JSON.stringify(value)})`;
  const waitVisible = value => wait(`visible(${el(value)})`, 30);
  const worked = id => `Object.keys(JSON.parse(d.defaultView.localStorage.getItem("km-coran-progress-v2:${id}") || "{}").completed || {})`;
  const chapter = number => `.surah-progress-card[data-surah="${number}"]`;
  const parentCard = id => `${el(selector('data-quran-select', id))}?.closest(".quran-child-card")`;
  async function pickProfile(type, id) {
    await go('/Profils.dc.html');
    const card = selector('data-type', type) + (id ? selector('data-id', id) : '');
    await waitVisible(card);
    await click(card);
    await wait('location.pathname!=="/Profils.dc.html" && !!d.body', 30);
  }
  async function journey() {
    await go('/applications/coran/#journey');
    await wait('all(".surah-progress-card").length===114', 30);
  }
  async function parentPage() {
    await go('/Compte.dc.html');
    await waitVisible(selector('data-quran-validate', child));
    await waitVisible(selector('data-quran-validate', sibling));
  }

  let firstVerse, firstChapter;
  await test('Android connecté, deux profils et accès au contenu Coran réservé', async () => {
    await go('/Connexion.dc.html');
    await wait('window.KM_CONFIG?.supabaseUrl==="https://family.invalid" && !!window.KMAuth');
    enableLogin();
    await submit();
    await waitVisible(selector('data-id', child));
    await waitVisible(selector('data-id', sibling));
    await pickProfile('child', child);
    await go('/applications/coran/#read/112/1');
    await wait('all("[data-verse-id]").length===4 && !!$("[data-verse-id=\'112:1\']")', 30);
    check(await js('d.defaultView.navigator.userAgent.includes("KMWAndroid") && d.defaultView.KMAuth.quranProgressOnDevice && d.defaultView.KMAuth.getActiveProfile().id===' + JSON.stringify(child)), 'identité Android/enfant absente');
    const { auth, content } = fixtureCounts();
    check(auth > 0 && content > 0, 'témoins positifs : connexion et contenu Coran réservé');
  });

  await test('Enfant : leçon réelle, progrès local, rechargement et aucun envoi', async () => {
    await go('/applications/coran/#home');
    await waitVisible('.home-hero [data-action=learn]');
    await click('.home-hero [data-action=learn]');
    await waitVisible('.lesson-verse');
    firstVerse = await js('$(".lesson-verse").dataset.verseId');
    check(/^\d+:\d+$/.test(firstVerse), 'identifiant du verset absent');
    firstChapter = Number(firstVerse.split(':')[0]);
    for (let step = 1; step <= 4; step++) {
      await wait(`$(".stepper [aria-current=step] span")?.textContent.trim()==="${step}"`);
      await click('[data-action=lesson-next]');
    }
    await wait('visible($(".panel.success"))');
    check(await js(`${worked(child)}.join(",")==="${firstVerse}"`), 'progression du verset absente du stockage enfant');
    await journey();
    await wait(`${el(chapter(firstChapter))}?.classList.contains("started")`);
    await wait('$("#storage-note")?.textContent.includes("sur cet appareil")');
    await js('d.location.reload()');
    await wait(`all(".surah-progress-card").length===114 && ${el(chapter(firstChapter))}?.classList.contains("started")`, 30);
    check(await js(`${worked(child)}.join(",")==="${firstVerse}"`), 'progrès perdu après rechargement');
    screen('quran-child-progress');
  });

  await test('Second profil enfant : aucun partage de la progression locale', async () => {
    check(firstVerse, 'leçon initiale non terminée');
    await pickProfile('child', sibling);
    await journey();
    await wait('d.defaultView.KMAuth.getActiveProfile().id===' + JSON.stringify(sibling));
    check(await js(`${worked(sibling)}.length===0 && ${el(chapter(firstChapter))}.innerText.includes("Pas commencée")`), 'progression du premier enfant visible chez le second');
    await pickProfile('child', child);
    await journey();
    await wait(`${el(chapter(firstChapter))}?.classList.contains("started")`);
  });

  await test('Parent : progression de chaque enfant et validation conservée sur cet Android', async () => {
    check(firstVerse, 'leçon initiale non terminée');
    await pickProfile('parent');
    await parentPage();
    await wait(`d.defaultView.KMAuth.getActiveProfile().type==="parent" && ${parentCard(child)}?.innerText.includes("1 verset travaillé") && ${parentCard(sibling)}?.innerText.includes("0 verset travaillé")`);
    const select = selector('data-quran-select', child);
    await js(`(${el(select)}.value="${firstChapter}")`);
    await click(selector('data-quran-validate', child));
    const remove = selector('data-quran-remove', firstChapter) + selector('data-child', child);
    await waitVisible(remove);
    await js('d.location.reload()');
    await waitVisible(remove);
    screen('quran-parent-validation');
    await pickProfile('child', child);
    await journey();
    await wait(`${el(chapter(firstChapter))}?.classList.contains("validated")`);
    await pickProfile('child', sibling);
    await journey();
    check(await js(`!${el(chapter(firstChapter))}.classList.contains("validated")`), 'validation visible dans un autre profil');
  });

  await test('Parent : retrait de la validation, progression du verset conservée', async () => {
    check(firstVerse, 'leçon initiale non terminée');
    await pickProfile('parent');
    await parentPage();
    const remove = selector('data-quran-remove', firstChapter) + selector('data-child', child);
    await waitVisible(remove);
    await click(remove);
    await wait(`!${el(remove)} && $("#quranMessage")?.textContent.includes("retirée")`);
    await pickProfile('child', child);
    await journey();
    await wait(`${el(chapter(firstChapter))}?.classList.contains("started") && !${el(chapter(firstChapter))}.classList.contains("validated")`);
    check(await js(`${worked(child)}.join(",")==="${firstVerse}"`), 'Le retrait de la validation a effacé le progrès');
  });

  await test('Aucun appel Supabase Coran de progression ou de validation', async () => {
    await sleep(500);
    const counts = fixtureCounts();
    writeFileSync('results/quran-requests.json', JSON.stringify(counts, null, 2));
    console.log('Quran fixture requests', JSON.stringify(counts));
    check(counts.auth > 0 && counts.content > 0, 'contrôles réseau positifs manquants');
    check(counts.forbidden.length === 0, 'appels Coran inattendus : ' + counts.forbidden.join(', '));
  });
}
