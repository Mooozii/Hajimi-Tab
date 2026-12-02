(function () {
  var DEFAULT_BG = '#0b1020';
  var DEFAULT_IMAGE =
    'radial-gradient(at 15% 18%, rgba(79, 70, 229, 0.45) 0px, transparent 55%),' +
    'radial-gradient(at 82% 16%, rgba(14, 165, 233, 0.35) 0px, transparent 50%),' +
    'radial-gradient(at 72% 85%, rgba(168, 85, 247, 0.32) 0px, transparent 55%),' +
    'radial-gradient(at 18% 82%, rgba(20, 184, 166, 0.25) 0px, transparent 50%)';

  var root = document.documentElement;
  var appliedTheme = 'dark';
  var bgColor = DEFAULT_BG;
  var bgImage = DEFAULT_IMAGE;

  try {
    var raw = window.localStorage.getItem('aurora_newtab_boot');
    if (raw) {
      var data = JSON.parse(raw);
      if (data && typeof data === 'object') {
        if (data.theme === 'light' || data.theme === 'dark') {
          appliedTheme = data.theme;
        }
        if (typeof data.bgColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(data.bgColor)) {
          bgColor = data.bgColor;
        }
        if (typeof data.lqip === 'string' && data.lqip.indexOf('data:image/') === 0) {
          bgImage = 'url("' + data.lqip.replace(/"/g, '') + '")';
        } else if (typeof data.bgImage === 'string' && data.bgImage.length > 0) {
          bgImage = data.bgImage;
        }
      }
    }
  } catch (_) {
    // Ignore storage parse failures and fall back to default dark aurora
  }

  root.classList.remove('dark', 'light');
  root.classList.add(appliedTheme);
  root.style.setProperty('--boot-bg', bgColor);
  root.style.setProperty('--boot-bg-image', bgImage);
})();
