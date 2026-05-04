// Carrey小工具 - 时间线页
var request = require('../../utils/request');

var CATEGORY_MAP = {
  work: { icon: '💼', name: '工作' },
  study: { icon: '📚', name: '学习' },
  life: { icon: '🏠', name: '生活' },
  inspiration: { icon: '💡', name: '灵感' },
  mood: { icon: '💭', name: '情绪' },
};

Page({
  data: {
    groups: [],
    loading: true,
    page: 1,
    hasMore: true,
    showModal: false,
    modalData: {},
  },

  onLoad: function () {
    this.loadData();
  },

  onShow: function () {
    // 每次显示刷新
    this.setData({ page: 1, groups: [], hasMore: true });
    this.loadData();
  },

  onPullDownRefresh: function () {
    var that = this;
    this.setData({ page: 1, groups: [], hasMore: true });
    this.loadData().then(function () {
      wx.stopPullDownRefresh();
    });
  },

  onReachBottom: function () {
    if (this.data.hasMore && !this.data.loading) {
      this.setData({ page: this.data.page + 1 });
      this.loadData();
    }
  },

  loadData: function () {
    var that = this;
    this.setData({ loading: true });

    var openid = wx.getStorageSync('openid');
    if (!openid) {
      this.setData({ loading: false, groups: [] });
      return Promise.resolve();
    }

    return request.getConversations(openid, this.data.page).then(function (res) {
      if (res.code === 0 && res.data) {
        var grouped = res.data.grouped || {};
        var newGroups = [];
        var currentGroups = that.data.groups;

        // 如果是第一页，替换；否则追加
        if (that.data.page === 1) {
          currentGroups = [];
        }

        // 将 API 返回的分组数据转为列表格式
        var dates = Object.keys(grouped).sort().reverse();
        for (var d = 0; d < dates.length; d++) {
          var date = dates[d];
          var convs = grouped[date];
          var items = [];
          for (var c = 0; c < convs.length; c++) {
            var conv = convs[c];
            var cat = CATEGORY_MAP[conv.category] || { icon: '📌', name: '其他' };
            items.push({
              id: conv.id,
              title: conv.title,
              summary: conv.summary,
              time: conv.time,
              category: conv.category,
              icon: cat.icon,
              categoryName: cat.name,
            });
          }
          newGroups.push({ date: date, conversations: items });
        }

        that.setData({
          groups: newGroups,
          loading: false,
          hasMore: res.data.pagination ? res.data.pagination.current_page < res.data.pagination.last_page : false,
        });
      } else {
        that.setData({ loading: false });
      }
    }).catch(function () {
      that.setData({ loading: false });
      wx.showToast({ title: '网络错误', icon: 'none' });
    });
  },

  showDetail: function (e) {
    var id = e.currentTarget.dataset.id;
    var that = this;

    wx.showLoading({ title: '加载中...' });
    request.getConversationDetail(id).then(function (res) {
      wx.hideLoading();
      if (res.code === 0 && res.data) {
        var conv = res.data.conversation;
        var cat = CATEGORY_MAP[conv.category] || { icon: '📌', name: '其他' };
        that.setData({
          showModal: true,
          modalData: {
            title: conv.title,
            category: conv.category,
            categoryName: cat.name,
            icon: cat.icon,
            messages: res.data.messages || [],
          },
        });
      }
    }).catch(function () {
      wx.hideLoading();
      wx.showToast({ title: '加载失败', icon: 'none' });
    });
  },

  closeModal: function () {
    this.setData({ showModal: false, modalData: {} });
  },

  stopPropagation: function () {},
});
