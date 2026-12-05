if (window.isSecureContext && location.protocol !== 'file:' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(error => {
      console.warn('离线缓存暂时没有就绪。', error);
    });
  });
}
