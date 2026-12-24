import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';
configure({ asyncUtilTimeout: 4000 });
HTMLElement.prototype.scrollIntoView ??= function () {};
// jsdom does not implement native dialog presentation. Real focus behavior needs browser QA.
HTMLDialogElement.prototype.showModal ??= function () {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function () {
  this.open = false;
};
