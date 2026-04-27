sap.ui.define([
	'sap/ui/core/Fragment',
    "trim/inventur/controller/App.controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
	"sap/m/MessageBox",
    "sap/m/MessageToast",
    "sap/ui/core/routing/History",
],
function (Fragment, App, JSONModel, Filter, FilterOperator, MessageBox, MessageToast, History) {
    "use strict";

    return App.extend("trim.inventur.controller.0100", {
        onInit: function () {
            App.prototype.onInit.apply(this, arguments);
            this.getRouter().getRoute("0100").attachPatternMatched(this._onObjectMatched, this);
        },

        _onObjectMatched: function (oEvent) {
            this.setScreenNumber("0100");

            this._showMessageAtStart();

            this._setFocus("inpLgpla");
        },

        _setFocus: function (sId) {
            setTimeout(function(){
                this.getView().byId(sId).focus();
                this.getView().byId(sId).selectText(0,99);
            }.bind(this), sId, 200);
        },

        onEnter: function(){
            this.getView().byId("inpLgpla").fireSubmit();
        },

        onScan: function(oEvent){
            var sScannedValue = oEvent.getSource().getValue();
            if (!sScannedValue){
                oEvent.getSource().setValueState("Error");
                return;
            }

            oEvent.getSource().setValueState("None");

            this.getView().setBusy(true);
            
            this._callFunctionImport("CheckBarcode", { 
                ScannedValue: sScannedValue,
                FieldName: oEvent.getSource().getName(),
            })
            .then(oData => {
                this.getView().setBusy(false);
                oEvent.getSource().setValue("");
                this.getRouter().navTo("0110", {LGTYP: oData.CheckBarcode.Lgtyp, LGPLA: oData.CheckBarcode.Lgpla, IVNUM: oData.CheckBarcode.Ivnum, IVPOS: oData.CheckBarcode.Ivpos}, false);
            })
            .catch(() => {
                oEvent.getSource().setValue("");
                this._setFocus(oEvent.getSource().getId());
            });
        }        
    });
});
