// Carrey小工具 - 知叙
App({
  globalData: {
    apiBase: 'http://localhost:8000',
    openid: '',
  },

  onLaunch: function () {
    var openid = wx.getStorageSync('openid');
    if (!openid) {
      openid = 'guest_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      wx.setStorageSync('openid', openid);
    }
    this.globalData.openid = openid;
  },
});
