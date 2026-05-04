// Carrey小工具 - 我的页
var request = require('../../utils/request');

var CATEGORY_MAP = {
  work: { icon: '💼', name: '工作', color: '#1565c0' },
  study: { icon: '📚', name: '学习', color: '#7b1fa2' },
  life: { icon: '🏠', name: '生活', color: '#2e7d32' },
  inspiration: { icon: '💡', name: '灵感', color: '#e65100' },
  mood: { icon: '💭', name: '情绪', color: '#c62828' },
};

Page({
  data: {
    nickname: '',
    shortOpenid: '',
    stats: { streak_days: 0, total_records: 0, category_counts: {} },
    categoryList: [],
  },

  onLoad: function () {
    var openid = wx.getStorageSync('openid') || '';
    var nickname = wx.getStorageSync('nickname') || '';
    this.setData({
      nickname: nickname,
      shortOpenid: openid.length > 8 ? openid.substr(0, 8) + '...' : openid,
    });
    this.loadStats();
  },

  onShow: function () {
    this.loadStats();
  },

  onPullDownRefresh: function () {
    var that = this;
    this.loadStats().then(function () {
      wx.stopPullDownRefresh();
    });
  },

  loadStats: function () {
    var that = this;
    var openid = wx.getStorageSync('openid');
    if (!openid) return Promise.resolve();

    return request.getUserStats(openid).then(function (res) {
      if (res.code === 0 && res.data) {
        var categoryCounts = res.data.category_counts || {};
        var total = 0;
        var catList = [];
        for (var key in categoryCounts) {
          total += categoryCounts[key];
        }
        for (var key in categoryCounts) {
          var cat = CATEGORY_MAP[key] || { icon: '📌', name: key };
          catList.push({
            key: key,
            icon: cat.icon,
            name: cat.name,
            count: categoryCounts[key],
            percent: total > 0 ? Math.round(categoryCounts[key] / total * 100) : 0,
          });
        }
        // 按数量排序
        catList.sort(function (a, b) { return b.count - a.count; });

        that.setData({
          stats: res.data,
          categoryList: catList,
          nickname: res.data.nickname || that.data.nickname,
        });
      }
    });
  },

  editNickname: function () {
    var that = this;
    wx.showModal({
      title: '修改昵称',
      content: '',
      editable: true,
      placeholderText: '输入新昵称',
      success: function (res) {
        if (res.confirm && res.content && res.content.trim()) {
          var nickname = res.content.trim();
          var openid = wx.getStorageSync('openid');
          wx.setStorageSync('nickname', nickname);
          that.setData({ nickname: nickname });

          if (openid) {
            request.updateUser(openid, nickname, '');
          }
        }
      },
    });
  },

  clearData: function () {
    var that = this;
    wx.showModal({
      title: '确认清除',
      content: '将清除所有本地数据，此操作不可撤销？',
      confirmText: '确认清除',
      confirmColor: '#e74c3c',
      success: function (res) {
        if (res.confirm) {
          wx.clearStorageSync();
          that.setData({
            nickname: '',
            stats: { streak_days: 0, total_records: 0, category_counts: {} },
            categoryList: [],
          });
          wx.showToast({ title: '已清除', icon: 'success' });
        }
      },
    });
  },
});
