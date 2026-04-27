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

    var sLgtyp, sLgpla, sIvnum, sIvpos, sMatnr, sMaktx, sCharg, sWerks, sLgort, sXchpf, sSobkz, sSonum, sMeins, sHsdat, sVfdat, sPath;

    return App.extend("trim/inventur/controller.0110", {
        onInit: function () {
            App.prototype.onInit.apply(this, arguments);
            this.getRouter().getRoute("0110").attachPatternMatched(this._onObjectMatched, this);
        },

        _onObjectMatched: function (oEvent) {
            this.setScreenNumber("0110");

            this._showMessageAtStart();
            
            sLgtyp = oEvent.getParameters().arguments.LGTYP;
            sLgpla = oEvent.getParameters().arguments.LGPLA;
            sIvnum = oEvent.getParameters().arguments.IVNUM;
            sIvpos = oEvent.getParameters().arguments.IVPOS;

            let oPosModel = this.getOwnerComponent().getModel("PosModel");
            if (!oPosModel) {
                oPosModel = new JSONModel({
                    Lgtyp: sLgtyp,
                    Lgpla: sLgpla,
                    Ivnum: sIvnum,
                    Ivpos: sIvpos,
                    Matnr: sMatnr,
                    Maktx: sMaktx,
                    Charg: sCharg,
                    Werks: sWerks,
                    Lgort: sLgort,
                    Xchpf: sXchpf,
                    Sobkz: sSobkz,
                    Sonum: sSonum,
                    Meins: sMeins,
                    Hsdat: sHsdat,
                    Vfdat: sVfdat,
                    Istat: false,
                    aCountedItems: [],
                    bConfirmMode: false
                });

                this.getOwnerComponent().setModel(oPosModel, "PosModel");
            }

            oPosModel.setProperty("/bConfirmMode", false);
            
            this.getView().byId("inpMatlabelCheck").setValueState("None");
            this.getView().byId("inpMatlabelCheck").setValue("");
            
            this._setFocus("inpMatlabelCheck");
        },


        _setFocus: function (sId) {
            setTimeout(function(){
                this.getView().byId(sId).focus();
                this.getView().byId(sId).selectText(0,99);
            }.bind(this), sId, 200);
        },

        onEnter: function(){       
            this.getView().byId("inpMatlabelCheck").fireSubmit();                    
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
                FieldName: oEvent.getSource().getName()
            })
            .then(oData => {
                this.getView().setBusy(false);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Matnr", oData.CheckBarcode.Matnr);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Maktx", oData.CheckBarcode.Maktx);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Charg", oData.CheckBarcode.Charg);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Lgort", oData.CheckBarcode.Lgort);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Xchpf", oData.CheckBarcode.Xchpf);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Sobkz", oData.CheckBarcode.Sobkz);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Sonum", oData.CheckBarcode.Sonum);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Meins", oData.CheckBarcode.Meins);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Werks", oData.CheckBarcode.Werks);

                let oDateFormat = sap.ui.core.format.DateFormat.getDateInstance({pattern: "dd.MM.yyyy"});
                let sFormattedHsdat = oDateFormat.format(oData.CheckBarcode.Hsdat);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Hsdat", sFormattedHsdat);

                let sFormattedVfdat = oDateFormat.format(oData.CheckBarcode.Vfdat);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Vfdat", sFormattedVfdat);

                this.getOwnerComponent().getModel("PosModel").setProperty("/Istat", !!oData.CheckBarcode.Istat);
                this.getRouter().navTo("0120", {LGTYP: sLgtyp, LGPLA: sLgpla, IVNUM: sIvnum, IVPOS: sIvpos, MATNR: oData.CheckBarcode.Matnr}, false);
            })
            .catch(() => {
                oEvent.getSource().setValue("");
                this._setFocus(oEvent.getSource().getId());
            });
        },

        onFinish: function(){
            this.getOwnerComponent().getModel("PosModel").setProperty("/bConfirmMode", true);
        },
        
        onFinishNo: function() {
            // Bricht ab und zeigt wieder den normalen Abschließen-Button
            this.getOwnerComponent().getModel("PosModel").setProperty("/bConfirmMode", false);
            
            // Fokus zurück aufs Scan-Feld, falls der User doch noch etwas scannen will
            this._setFocus("inpMatlabelCheck"); 
        },

        onFinishYes: function() {
            this.getOwnerComponent().getModel("PosModel").setProperty("/bConfirmMode", false);
            
            this.getView().setBusy(true);

            var oModel = this.getOwnerComponent().getModel("PosModel");


            var oParams = {
                Ivnum: oModel.getProperty("/Ivnum") || "",
                Value: "",  
                Curr:  "",  
                Mm:    "X"  
            };

    
            this._callFunctionImport("FinishInventory", oParams)
            .then(function() {
                this.getView().setBusy(false);
                sap.m.MessageToast.show("Inventur erfolgreich abgeschlossen!");
                
                oModel.setProperty("/aCountedItems", []);
                oModel.setProperty("/Ivnum", "");
                
                this.getRouter().navTo("0100", {}, true);
            }.bind(this))
            .catch(function(oError) {
                this.getView().setBusy(false);
                
                try {
                    var oErrorObj = JSON.parse(oError.responseText);
                    sap.m.MessageBox.error(oErrorObj.error.message.value);
                } catch (e) {
                    sap.m.MessageBox.error("Fehler beim Abschließen der Inventur. Bitte Log prüfen.");
                }
            }.bind(this));
        }
    });
});
