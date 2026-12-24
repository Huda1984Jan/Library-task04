/*global QUnit*/

sap.ui.define([
	"com/huda/library/controller/MainLib.controller"
], function (Controller) {
	"use strict";

	QUnit.module("MainLib Controller");

	QUnit.test("I should test the MainLib controller", function (assert) {
		var oAppController = new Controller();
		oAppController.onInit();
		assert.ok(oAppController);
	});

});
