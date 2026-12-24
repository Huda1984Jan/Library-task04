sap.ui.define([], function () {
  "use strict";

  return {
    formatStatusState: function (sStatus) {
      switch (sStatus) {
        case "Available":
          return "Success";

        case "Borrowed":
          return "Error";

        case "Reserved":
          return "Warning";

        default:
          return "None";
      }
    },
  };
});
