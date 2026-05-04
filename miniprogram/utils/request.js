// Carrey小工具 - 知叙 网络请求封装
var BASE_URL = 'http://localhost:8000';

function request(url, options) {
  var method = (options && options.method) || 'GET';
  var data = (options && options.data) || {};

  return new Promise(function (resolve, reject) {
    wx.request({
      url: BASE_URL + url,
      method: method,
      data: data,
      header: { 'Content-Type': 'application/json' },
      success: function (res) {
        if (res.statusCode === 200) {
          resolve(res.data);
        } else {
          reject(new Error('请求失败: ' + res.statusCode));
        }
      },
      fail: function () {
        reject(new Error('网络连接失败'));
      },
    });
  });
}

// ===== API 方法 =====

function getUserStats(openid) {
  return request('/api/user/stats?openid=' + encodeURIComponent(openid));
}

function updateUser(openid, nickname, avatar) {
  return request('/api/user/update', {
    method: 'POST',
    data: { openid: openid, nickname: nickname, avatar: avatar },
  });
}

function sendMessage(openid, message, type) {
  return request('/api/conversations', {
    method: 'POST',
    data: { openid: openid, message: message, type: type || 'text' },
  });
}

function getConversations(openid, page) {
  return request('/api/conversations?openid=' + encodeURIComponent(openid) + '&page=' + (page || 1));
}

function getConversationDetail(id) {
  return request('/api/conversations/' + id);
}

module.exports = {
  request: request,
  getUserStats: getUserStats,
  updateUser: updateUser,
  sendMessage: sendMessage,
  getConversations: getConversations,
  getConversationDetail: getConversationDetail,
};
