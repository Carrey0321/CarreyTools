// Carrey小工具 - 知叙 聊天页
var request = require('../../utils/request');
var app = getApp();

Page({
  data: {
    messages: [],
    inputText: '',
    loading: false,
    scrollToId: '',
    streakDays: 0,
    openid: '',
    isRecording: false,
    recorderManager: null,
  },

  onLoad: function () {
    var openid = wx.getStorageSync('openid') || app.globalData.openid;
    this.setData({ openid: openid });

    // 加载用户统计
    this.loadStats();
  },

  onShow: function () {
    this.loadStats();
  },

  loadStats: function () {
    var that = this;
    request.getUserStats(this.data.openid).then(function (res) {
      if (res.code === 0 && res.data) {
        that.setData({ streakDays: res.data.streak_days || 0 });
      }
    });
  },

  onInput: function (e) {
    this.setData({ inputText: e.detail.value });
  },

  doSend: function () {
    var text = this.data.inputText.trim();
    if (!text || this.data.loading) return;

    var that = this;
    var messages = this.data.messages;
    messages.push({ role: 'user', content: text, id: Date.now() });
    this.setData({ messages: messages, inputText: '', loading: true });

    // 滚动到底部
    setTimeout(function () {
      that.setData({ scrollToId: 'scroll-bottom' });
    }, 100);

    // 调用 API
    request.sendMessage(this.data.openid, text).then(function (res) {
      if (res.code === 0) {
        var msgs = that.data.messages;
        msgs.push({ role: 'assistant', content: res.data.reply, id: Date.now() + 1 });
        that.setData({ messages: msgs, loading: false });
        that.loadStats();
      } else {
        that.setData({ loading: false });
        wx.showToast({ title: res.msg || '发送失败', icon: 'none' });
      }
      // 滚动到底部
      setTimeout(function () {
        that.setData({ scrollToId: 'scroll-bottom' });
      }, 100);
    }).catch(function (err) {
      that.setData({ loading: false });
      wx.showToast({ title: '网络错误，请重试', icon: 'none' });
    });
  },

  toggleVoice: function () {
    var that = this;
    if (!this.data.recorderManager) {
      var recorder = wx.getRecorderManager();
      recorder.onStop(function (res) {
        if (res.tempFilePath) {
          // 使用语音识别（需要微信同声传译插件或其他方案）
          // MVP阶段：提示用户语音功能开发中，先使用文字输入
          wx.showToast({ title: '语音功能开发中', icon: 'none' });
        }
      });
      this.setData({ recorderManager: recorder });
    }
    wx.showToast({ title: '语音功能开发中，请使用文字输入', icon: 'none' });
  },

  stopVoice: function () {
    if (this.data.recorderManager) {
      this.data.recorderManager.stop();
    }
    this.setData({ isRecording: false });
  },
});
