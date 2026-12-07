/** Replace the child history entry when the host already recorded a navigation or restored history. */
export function navigatePreviewFrame(frame: HTMLIFrameElement, location: string, replace = false) {
  const target = new URL(location, frame.ownerDocument.baseURI).href;
  if (replace && frame.contentWindow) {
    frame.contentWindow.location.replace(target);
  } else {
    frame.src = target;
  }
}
