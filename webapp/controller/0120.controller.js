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

    var sLgtyp, sLgpla, sIvnum, sIvpos, sMatnr, sMaktx, sCharg, sLgort, sXchpf, sHsdat, sVfdat, sPath;

    return App.extend("trim/inventur/controller.0120", {
        onInit: function () {
            App.prototype.onInit.apply(this, arguments);
            this.getRouter().getRoute("0120").attachPatternMatched(this._onObjectMatched, this);
        },

        _onObjectMatched: function (oEvent) {
            this.setScreenNumber("0120");

            this._showMessageAtStart();
            
            this.getView().byId("inpMenge").setValueState("None");
            this.getView().byId("inpMenge").setValue("");
            
            this._setFocus("inpMenge");
        },


        _setFocus: function (sId) {
            setTimeout(function(){
                this.getView().byId(sId).focus();
                this.getView().byId(sId).selectText(0,99);
            }.bind(this), sId, 200);
        },

        onEnter: function(){       
            this.getView().byId("inpMenge").fireSubmit();                    
        },

        onScan: function(oEvent){
            var oInput = oEvent.getSource(); 
            var sMenge = oInput.getValue();
            
            if (!sMenge || parseFloat(sMenge) < 0){
                oInput.setValueState("Error");
                return;
            }
            oInput.setValueState("None");

            this.getView().setBusy(true);

            let oPosModel = this.getOwnerComponent().getModel("PosModel");
            let oODataModel = this.getView().getModel(); 

            var oPayload = {
                Ivnum: oPosModel.getProperty("/Ivnum"),
                Ivpos: oPosModel.getProperty("/Ivpos"),
                Matnr: oPosModel.getProperty("/Matnr"),
                Charg: oPosModel.getProperty("/Charg") || "",
                Werks: oPosModel.getProperty("/Werks") || "",
                Lgort: oPosModel.getProperty("/Lgort") || "",
                Bestq: oPosModel.getProperty("/Bestq") || "",
                Sobkz: oPosModel.getProperty("/Sobkz") || "",
                Menge: sMenge,
                Meins: oPosModel.getProperty("/Meins")
            };


            oODataModel.create("/CountPositionSet", oPayload, {
                success: function(oData, response) {
                    this.getView().setBusy(false);

                    let aItems = oPosModel.getProperty("/aCountedItems") || [];
                    
                    aItems.push(oPayload);
                    oPosModel.setProperty("/aCountedItems", aItems);
                    
                    oPosModel.setProperty("/Istat", true);

                    sap.m.MessageToast.show("Zählung erfolgreich gespeichert");

                    window.history.go(-1);
                }.bind(this),
                
                error: function(oError) {
                    this.getView().setBusy(false);
                    oInput.setValue("");
                    this._setFocus(oInput.getId());
                    
                    try {
                        var oErrorObj = JSON.parse(oError.responseText);
                        sap.m.MessageBox.error(oErrorObj.error.message.value);
                    } catch (e) {
                        sap.m.MessageBox.error("Fehler beim Speichern der Zählung.");
                    }
                }.bind(this)
            });
            // var sScannedValue = oEvent.getSource().getValue();
            // if (!sScannedValue){
            //     oEvent.getSource().setValueState("Error");
            //     return;
            // }

            // oEvent.getSource().setValueState("None");

            // this.getView().setBusy(true);
            // let oModel = this.getOwnerComponent().getModel("PosModel");
            
            // this._callFunctionImport("CheckBarcode", { 
            //     ScannedValue: sScannedValue,
            //     FieldName: oEvent.getSource().getName()
            // })
            // .then(oData => {
            //     this.getView().setBusy(false);

            //     let aItems = oModel.getProperty("/aCountedItems") || [];
            //     aItems.push({
            //         Matnr: oModel.getProperty("/Matnr"),
            //         Charg: oModel.getProperty("/Charg"),
            //         Werks: oModel.getProperty("/Werks"),
            //         Lgort: oModel.getProperty("/Lgort"),
            //         Bestq: oModel.getProperty("/Bestq"),
            //         Menge: this.getView().byId("inpMenge").getValue(),
            //         Meins: oModel.getProperty("/Meins")
            //     });
            //     oModel.setProperty("/aCountedItems", aItems);

            //     window.history.go(-1);

            //     // this.getRouter().navTo("0120", {LGTYP: sLgtyp, VLPLA: sLgpla, IVNUM: sIvnum, IVPOS: sIvpos}, false);
            // })
            // .catch(() => {
            //     oEvent.getSource().setValue("");
            //     this._setFocus(oEvent.getSource().getId());
            // });
        },

        onChange: function(){
            var oModel = this.getView().getModel("PosModel");
            oModel.setProperty("/Istat", false); 

            this._setFocus("inpMenge");
        },

        onDelete: function(){
            var oModel = this.getOwnerComponent().getModel("PosModel");
            var oData = oModel.getData();

            sap.m.MessageBox.confirm("Möchten Sie diese Zählung wirklich löschen?", {
                onClose: function(oAction) {
                    if (oAction === sap.m.MessageBox.Action.OK) {
                        this.getView().setBusy(true);

                        this._callFunctionImport("DeleteInventoryCount", {
                            Ivnum: oData.Ivnum || "",
                            Ivpos: oData.Ivpos || "",
                            Lgtyp: oData.Lgtyp || "",
                            Lgpla: oData.Lgpla || "",
                            Matnr: oData.Matnr || "",
                            Charg: oData.Charg || "",
                            Bestq: oData.Bestq || "",
                            Sobkz: oData.Sobkz || "",
                            Sonum: oData.Sonum || ""
                        })
                        .then(function() {
                            this.getView().setBusy(false);
                            
                            // 1. Aus der lokalen Tabelle im Modell entfernen (damit 0110 aktuell ist)
                            var aItems = oModel.getProperty("/aCountedItems") || [];
                            var aFilteredItems = aItems.filter(function(item) {
                                    return !(item.Ivnum === oData.Ivnum && item.Ivpos === oData.Ivpos);
                                });
                            oModel.setProperty("/aCountedItems", aFilteredItems);

                            // 2. Zurück zum Scan-Screen
                            sap.m.MessageToast.show("Zählung gelöscht");
                            this.getRouter().navTo("0110", {
                                LGTYP: oData.Lgtyp, LGPLA: oData.Lgpla, IVNUM: oData.Ivnum, IVPOS: oData.Ivpos
                            }, true);
                        }.bind(this))
                        .catch(function() {
                            this.getView().setBusy(false);
                        }.bind(this));
                    }
                }.bind(this)
            });
        },
     
    });
});
