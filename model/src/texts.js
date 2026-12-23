// The sentences that the page shows about the reader, by code. {size} and {left} are filled by the page.
export const SAY = {
  offer: 'Read on this computer', offerSize: 'A small model runs on your own graphics card. It is downloaded once ({size}) and your browser keeps it. Your words are not sent anywhere.',
  goOn: 'Go on with the download ({left} left)', downloading: 'Downloading: {loaded} of {size}', paused: 'Paused. What arrived is kept.', preparing: 'Preparing the graphics card…', ready: 'Ready. From here on, reading makes no request to any site.',
  notKept: 'This browser did not keep the files, so next time they are downloaded again.', reading: 'Reading on this computer…', restarted: 'The graphics card had to start again. Reading…', slow: 'This computer needs more time. You can wait, stop and use what has been read, or fill in the form.',
  forget: 'Delete the files from this computer', sector: 'What does your business do? The small model often gets this wrong, so please choose it.',
};
// why it cannot run here, and the way out: the form always works and needs no model
const FORM = ' The form does the same job without any model.';
export const WHY = {
  'no-webgpu': 'This browser cannot use the graphics card. A recent Chrome or Edge on a computer can.' + FORM, 'no-adapter': 'The browser found no graphics card that it can use on this computer.' + FORM, 'no-f16': 'This graphics card lacks a feature that the model needs (half precision).' + FORM,
  'small-gpu': 'The graphics card of this computer is too small for the model.' + FORM, 'small-device': 'Reading here needs about 2 GB of free memory, so it is not offered on phones or on computers with little memory.' + FORM,
  download: 'The download stopped. What arrived is kept, and it goes on from there when you try again.', memory: 'There was not enough memory. Close other tabs and try again, or use the form.', lost: 'The graphics card stopped answering, and starting it again did not help.' + FORM, failed: 'It could not run on this computer.' + FORM,
};
