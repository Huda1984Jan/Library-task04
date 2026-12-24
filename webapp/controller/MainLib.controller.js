sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/core/Fragment",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "com/huda/library/model/formatter",
  ],
  (
    Controller,
    Filter,
    FilterOperator,
    Fragment,
    MessageToast,
    MessageBox,
    formatter,
  ) => {
    "use strict";

    return Controller.extend("com.huda.library.controller.MainLib", {
      formatter: formatter,
      //------------------------------------------------------------//
      onInit() {
        var oBookModel = this.getOwnerComponent().getModel("books");

        // Initialize Recently Added after JSON loading
        oBookModel.attachRequestCompleted(function () {
          if (oBookModel.getProperty("/recentlyAdded") === undefined) {
            oBookModel.setProperty("/recentlyAdded", []);
          }

          console.log("Books loaded:", oBookModel.getProperty("/books"));

          console.log(
            "Recently Added:",
            oBookModel.getProperty("/recentlyAdded"),
          );
        });
      },
      //------------------------------------------------------------//
      // Search function for the book list
      onSearchBooks: function (oEvent) {
        var sQuery = oEvent.getParameter("newValue");
        var oFilter = new Filter("Title", FilterOperator.Contains, sQuery);
        var oList = this.byId("_IDGenTable");
        var oBinding = oList.getBinding("items");
        if (sQuery) {
          oBinding.filter([oFilter]);
        } else {
          oBinding.filter([]);
        }
      },
      //------------------------------------------------------------//
      // Function to open the Add Book dialog
      onOpenAddBook: async function () {
        this._editBookPath = null;
        var oView = this.getView();

        if (!this.oAddBookDialog) {
          this.oAddBookDialog = await Fragment.load({
            id: oView.getId(),
            name: "com.huda.library.view.fragments.AddBook",
            controller: this,
          });
          this.getView().addDependent(this.oAddBookDialog);
        }
        this.oAddBookDialog.open();
      },
      // Function to close the Add Book dialog
      onCloseAddBook: function () {
        if (this.oAddBookDialog) {
          this.oAddBookDialog.close();
        }
      },
      // Function to save a new book to the model
      onSaveBook: function () {
        // Get values from Add Book form
        var sTitle = this.byId("bookTitle").getValue().trim();
        var sAuthor = this.byId("bookAuthor").getValue().trim();
        var sGenre = this.byId("bookGenre").getSelectedKey();
        var sPublishedDate = this.byId("bookPublishedDate").getValue();
        var iCopies = Number(this.byId("bookCopies").getValue());
        var sStatus = this.byId("bookStatus").getSelectedKey();
        var bReferenceOnly = this.byId("bookReferenceOnly").getSelected();
        var sNotes = this.byId("bookNotes").getValue().trim();

        // Validate required fields
        if (!sTitle || !sAuthor || !sGenre) {
          MessageToast.show("Please enter Title, Author and Genre.");
          return;
        }

        // Get Books Model
        var oBookModel = this.getOwnerComponent().getModel("books");
        // Check if dialog is in Edit Mode
        if (this._editBookPath) {
          // Get original book data
          var oOldBook = oBookModel.getProperty(this._editBookPath);

          // Update existing book without changing its ID
          var oUpdatedBook = {
            ...oOldBook,
            Title: sTitle,
            Author: sAuthor,
            Genre: sGenre,
            PublishedDate: sPublishedDate,
            Copies: iCopies,
            ReferenceOnly: bReferenceOnly,
            Status: sStatus,
            Notes: sNotes,
          };

          oBookModel.setProperty(this._editBookPath, oUpdatedBook);

          // Clear Edit Mode
          this._editBookPath = null;

          // Close dialog
          this.oAddBookDialog.close();

          MessageToast.show("Book updated successfully!");

          return;
        }
        // Get existing collections
        var aBooks = oBookModel.getProperty("/books") || [];
        var aRecentlyAdded = oBookModel.getProperty("/recentlyAdded") || [];

        // Generate unique Book ID
        var aAllBooks = aBooks.concat(aRecentlyAdded);

        var iMaxId = aAllBooks.reduce(function (iMax, oBook) {
          var iCurrentId = parseInt((oBook.ID || "").replace("B", ""), 10);

          return Math.max(iMax, isNaN(iCurrentId) ? 0 : iCurrentId);
        }, 0);

        var sNewId = "B" + String(iMaxId + 1).padStart(3, "0");

        // Create new book
        var oNewBook = {
          ID: sNewId,
          Title: sTitle,
          Author: sAuthor,
          Genre: sGenre,
          PublishedDate: sPublishedDate,
          Copies: iCopies,
          ReferenceOnly: bReferenceOnly,
          Status: sStatus,
          Notes: sNotes,
        };

        // Add to Recently Added only
        var aUpdatedRecentlyAdded = aRecentlyAdded.slice();

        aUpdatedRecentlyAdded.push(oNewBook);

        oBookModel.setProperty("/recentlyAdded", aUpdatedRecentlyAdded);

        // Close dialog
        this.oAddBookDialog.close();

        // Success message
        MessageToast.show("Book added successfully!");
      },
      //------------------------------------------------------------//
      // Handle table selection
      onSelectionChange: function () {
        var oTable = this.byId("_IDGenTable");

        var iSelectedCount = oTable.getSelectedItems().length;

        // Edit is enabled only for one selected book
        this.byId("btnEditBook").setEnabled(iSelectedCount === 1);

        // Delete is enabled for one or more selected books
        this.byId("btnDeleteBook").setEnabled(iSelectedCount > 0);
      },
      //------------------------------------------------------------//
      // Delete selected books (Single Delete & Multi-Delete)
      onDeleteSelected: function () {
        var oTable = this.byId("_IDGenTable");

        // Get selected rows
        var aSelectedItems = oTable.getSelectedItems();

        // Check selection
        if (aSelectedItems.length === 0) {
          MessageToast.show("Please select at least one book.");
          return;
        }

        // Get selected book objects
        var aSelectedBooks = aSelectedItems.map(function (oItem) {
          return oItem.getBindingContext("books").getObject();
        });

        var iSelectedCount = aSelectedBooks.length;

        // Confirmation message
        var sMessage =
          iSelectedCount === 1
            ? "Are you sure you want to delete this book?"
            : "Are you sure you want to delete these " +
              iSelectedCount +
              " books?";

        MessageBox.confirm(sMessage, {
          title: "Confirm Delete",

          actions: [MessageBox.Action.OK, MessageBox.Action.CANCEL],

          emphasizedAction: MessageBox.Action.OK,

          onClose: function (sAction) {
            if (sAction !== MessageBox.Action.OK) {
              return;
            }

            // Get Books Model
            var oBookModel = this.getOwnerComponent().getModel("books");

            // Get original books
            var aBooks = oBookModel.getProperty("/books") || [];

            // Remove selected books
            var aUpdatedBooks = aBooks.filter(function (oBook) {
              return !aSelectedBooks.includes(oBook);
            });

            // Update model
            oBookModel.setProperty("/books", aUpdatedBooks);

            // Clear table selection
            oTable.removeSelections(true);

            // Update button states
            this.onSelectionChange();

            // Success message
            MessageToast.show(
              iSelectedCount === 1
                ? "Book deleted successfully!"
                : iSelectedCount + " books deleted successfully!",
            );
          }.bind(this),
        });
      },
      //------------------------------------------------------------//
      onResetAddBookForm: function () {
        this.byId("bookTitle").setValue("");
        this.byId("bookAuthor").setValue("");
        this.byId("bookGenre").setSelectedKey("");
        this.byId("bookPublishedDate").setValue("");
        this.byId("bookCopies").setValue(1);
        this.byId("bookStatus").setSelectedKey("Available");
        this.byId("bookReferenceOnly").setSelected(false);
        this.byId("bookNotes").setValue("");
      },
      //------------------------------------------------------------//
      // Function to open the Edit Book dialog
      onOpenEditBook: async function () {
        var oTable = this.byId("_IDGenTable");
        var aSelectedItems = oTable.getSelectedItems();

        // Only one book can be edited
        if (aSelectedItems.length !== 1) {
          MessageToast.show("Please select one book to edit.");
          return;
        }

        var oSelectedItem = aSelectedItems[0];

        // Get selected book context
        var oContext = oSelectedItem.getBindingContext("books");

        // Store selected book path
        this._editBookPath = oContext.getPath();

        // Load dialog if not created
        var oView = this.getView();

        if (!this.oAddBookDialog) {
          this.oAddBookDialog = await Fragment.load({
            id: oView.getId(),
            name: "com.huda.library.view.fragments.AddBook",
            controller: this,
          });

          oView.addDependent(this.oAddBookDialog);
        }

        // Get selected book data
        var oBook = oContext.getObject();

        // Fill form fields
        this.byId("bookTitle").setValue(oBook.Title || "");
        this.byId("bookAuthor").setValue(oBook.Author || "");
        this.byId("bookGenre").setSelectedKey(oBook.Genre || "");
        this.byId("bookPublishedDate").setValue(oBook.PublishedDate || "");
        this.byId("bookCopies").setValue(oBook.Copies || 0);
        this.byId("bookStatus").setSelectedKey(oBook.Status || "Available");
        this.byId("bookReferenceOnly").setSelected(!!oBook.ReferenceOnly);
        this.byId("bookNotes").setValue(oBook.Notes || "");

        // Change dialog title
        this.oAddBookDialog.setTitle("Edit Book");

        // Open dialog
        this.oAddBookDialog.open();
      },
    });
  },
);
