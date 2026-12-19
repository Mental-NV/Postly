import '@testing-library/jest-dom'

// jsdom lacks the native dialog methods. Browser tests cover focus and Escape.
HTMLDialogElement.prototype.showModal = function () { this.open = true }
HTMLDialogElement.prototype.close = function () { this.open = false }
