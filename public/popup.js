(function () {
  function openTab(url) {
    if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.create) {
      chrome.tabs.create({ url: url });
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    window.close();
  }

  var btnNewTab = document.getElementById('btn-newtab');
  var btnBookmarks = document.getElementById('btn-bookmarks');
  var btnExt = document.getElementById('btn-ext');

  if (btnNewTab) {
    btnNewTab.addEventListener('click', function () {
      if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.create) {
        chrome.tabs.create({});
      } else {
        window.open('chrome://newtab', '_blank', 'noopener,noreferrer');
      }
      window.close();
    });
  }

  if (btnBookmarks) {
    btnBookmarks.addEventListener('click', function () {
      openTab('chrome://bookmarks/');
    });
  }

  if (btnExt) {
    btnExt.addEventListener('click', function () {
      var extId =
        typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id
          ? chrome.runtime.id
          : '';
      openTab(extId ? 'chrome://extensions/?id=' + extId : 'chrome://extensions/');
    });
  }
})();
