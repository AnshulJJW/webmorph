/**
 * Sends a layout vote to POST /api/feedback.
 *
 * Fire and forget, on purpose. By the time this runs the answer is already in
 * localStorage, and that is what the UI reads back - so a vote that does not
 * reach the server costs nothing worth telling the user about, and nothing
 * worth retrying. Under `vite preview`, or on any host that does not execute
 * the /api folder, this simply does not land and the app behaves exactly as
 * it did before the endpoint existed. Same bargain as src/data/remote.js: a
 * real backend when there is one, and a dashboard that still works when
 * there is not.
 *
 * What goes over the wire is the mode key - 'investigate', 'report' - and not
 * the sentence the operator typed. The vote is about the layout, so the free
 * text would be extra data for no extra answer.
 */

const ENDPOINT = '/api/feedback';

export function sendFeedback(intent, helpful, timestamp) {
  // keepalive, so a vote still goes out if the tab is closed right after it.
  fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ intent, helpful, timestamp }),
    keepalive: true,
  })
    .then((response) => {
      // A rejected body means the two sides disagree about the shape, which is
      // a bug worth seeing in the console even though the user need not care.
      if (!response.ok) {
        console.info('[webmorph] feedback not sent - ' + ENDPOINT + ' responded ' + response.status);
      }
    })
    .catch((error) => {
      // Deliberately info, not error: the vote is saved locally either way.
      console.info('[webmorph] feedback not sent -', error.message);
    });
}
