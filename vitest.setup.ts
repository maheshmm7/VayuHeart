import "@testing-library/jest-dom/vitest";
// jsdom has no native modal implementation; actual modality is checked in a browser.
HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
