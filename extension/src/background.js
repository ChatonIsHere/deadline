// The toolbar button opens the sidebar: Chrome's side panel, or Firefox's sidebar (which it also
// closes). That's all the extension does: the sidebar is Deadline's own page, in a frame.
const ext = globalThis.browser ?? globalThis.chrome;

if (ext.sidePanel?.setPanelBehavior) {
    ext.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
} else if (ext.sidebarAction) {
    ext.action.onClicked.addListener(() => ext.sidebarAction.toggle());
}
