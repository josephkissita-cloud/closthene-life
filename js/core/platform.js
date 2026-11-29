// Plateforme Android : plein écran immersif, verrouillage paysage, écran "tourne ton téléphone",
// service worker (jeu hors ligne), invite d'installation de l'application.
import { G } from './G.js';

export class Platform {
  constructor() {
    G.platform = this;
    this.native = !!window.Capacitor?.isNativePlatform?.();
    this.installEvt = null;
    this.standalone = matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true || this.native;
    document.body.classList.toggle('app-installed', this.standalone);
    this._portrait();
    addEventListener('resize', () => this._portrait());
    screen.orientation?.addEventListener?.('change', () => this._portrait());
    // Premier contact : plein écran + paysage (exigé par les navigateurs : geste utilisateur)
    const first = () => { this.immersive(); };
    addEventListener('pointerdown', first, { capture: true });
    addEventListener('keydown', first, { capture: true });
    addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this.installEvt = e; document.body.classList.add('can-install'); });
    addEventListener('appinstalled', () => { this.installEvt = null; document.body.classList.remove('can-install'); G.ui?.toast?.('CLOSTHENE LIFE est installé sur ton téléphone.', 'good'); });
    if ('serviceWorker' in navigator && location.protocol !== 'file:' && !this.native) {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).then((r) => { this.sw = r; }).catch(() => { this.sw = null; });
    }
    document.querySelectorAll('[data-install]').forEach((b) => b.addEventListener('click', () => this.install()));
  }
  isPortrait() { return innerHeight > innerWidth * 1.05; }
  _portrait() {
    const p = this.isPortrait() && (G.input?.isTouch || 'ontouchstart' in window);
    document.body.classList.toggle('portrait', p);
    if (p && G.started && G.mode === 'play') G.menus?.pause?.();
  }
  async immersive() {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && el.requestFullscreen && (G.input?.isTouch || this.standalone)) await el.requestFullscreen({ navigationUI: 'hide' });
    } catch (e) { /* refusé : on continue */ }
    try { await screen.orientation?.lock?.('landscape'); } catch (e) { /* pas supporté hors plein écran / ordinateur */ }
    this._portrait();
  }
  enterGame() { this.immersive(); }
  async install() {
    if (this.installEvt) { this.installEvt.prompt(); const r = await this.installEvt.userChoice.catch(() => null); if (r?.outcome === 'accepted') this.installEvt = null; return; }
    G.ui?.modal?.('Installer CLOSTHENE LIFE', `<div class="inst">
      <p><b>Sur ton téléphone Android (HONOR) avec Chrome :</b></p>
      <ol><li>Ouvre le jeu dans <b>Chrome</b>.</li><li>Touche le menu <b>⋮</b> en haut à droite.</li><li>Choisis <b>« Installer l'application »</b> ou <b>« Ajouter à l'écran d'accueil »</b>.</li><li>Lance <b>CLOSTHENE LIFE</b> depuis l'icône : plein écran, en paysage, et jouable hors ligne.</li></ol>
      <p><b>Version APK :</b> télécharge <a href="download/closthene-life.apk" download>closthene-life.apk</a>, ouvre le fichier, autorise « Installer des applis inconnues » pour Chrome/Fichiers, puis installe.</p></div>`);
  }
  quit() {
    if (this.native && window.Capacitor?.Plugins?.App) { window.Capacitor.Plugins.App.exitApp(); return; }
    try { document.exitFullscreen?.(); } catch (e) {}
    G.ui?.toast?.('Partie sauvegardée. Tu peux fermer l\'application : elle reprendra ici.', 'good');
  }
}
