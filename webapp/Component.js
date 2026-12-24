sap.ui.define(
  ["sap/ui/core/UIComponent", "com/huda/library/model/models"],
  (UIComponent, models) => {
    "use strict";

    return UIComponent.extend("com.huda.library.Component", {
      metadata: {
        manifest: "json",
        interfaces: ["sap.ui.core.IAsyncContentCreation"],
      },

      init() {
        // call the base component's init function
        UIComponent.prototype.init.apply(this, arguments);

        // set the device model
        this.setModel(models.createDeviceModel(), "device");
        
        // set the book model
        this.setModel(models.createBookModel(), "books");

        // enable routing
        this.getRouter().initialize();
      },
    });
  },
);
