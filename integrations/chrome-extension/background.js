// Bấm icon extension -> mở POS ở khung bên phải
chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: 'lx', title: 'Đưa vào đơn Lãm Xưởng', contexts: ['selection'] });
    [['sdt', 'Số điện thoại'], ['ten', 'Tên khách'], ['dc', 'Địa chỉ giao'], ['note', 'Ghi chú đơn']]
      .forEach(([id, t]) => chrome.contextMenus.create({ id: 'lx-' + id, parentId: 'lx', title: t + ': "%s"', contexts: ['selection'] }));
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const field = String(info.menuItemId).replace('lx-', '');
  // mở khung bên phải (phải gọi ngay trong lúc người dùng bấm), rồi gửi dữ liệu sang
  chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});
  chrome.runtime.sendMessage({ type: 'lx-fill', field, value: info.selectionText }).catch(() => {});
});
