// Bayazit Chart-Bot – Indikatoren + Zeichnen auf ein Canvas (2D-Kontext).
// Bewusst ohne Browser-Abhängigkeiten außer dem Canvas-Kontext, damit es später auch in einem Discord-Bot (node-canvas) läuft.
// Benötigt gz-core.js (pivots, structure, analyzeStd, analyzeSK).
"use strict";
const CC=(()=>{
const G=typeof module!=="undefined"&&typeof window==="undefined"?require("./gz-core.js"):{pivots,structure,analyzeStd,analyzeSK};
const PIV={"1m":5,"3m":5,"5m":5,"15m":10,"30m":5,"1h":7,"2h":10,"4h":14,"12h":12,"1d":12,"1w":15,"1M":12};

// ---------- Standard-Einstellungen ----------
const DEF={
  pivot:{auto:true,len:10},
  sk:{on:false,st:"bwi",cLong:"#3ccf8a",cShort:"#ff6b5e",cZone:"#f0a33a",cEntry:"#f0a33a",cSL:"#ff6b5e",cTarget:"#5b9bff"},
  gz:{on:false,ab:"0",show:"eigen",sLine:true,s0:true,s5:true,sZ:true,s1:true,sT1:true,sT2:true,cZone:"#f0a33a",cTP:"#5b9bff",cLine:"#8d99ab"},
  fib:{on:false,levels:"0.5,0.559,0.618,0.667,0.786,0.886,1.272,1.618",zone:true,zr:"a",cLevel:"#e7ecf3",cGold:"#26c6da",cZone:"#ffeb3b",cExt1:"#ba68c8",cExt2:"#5b9bff"},
  dfib:{on:false,set:"sk",dir:"auto",lb:100,sm:5,lE:"0,0.5,0.618,0.786,0.882,1,1.618",lSK:"0,0.5,0.559,0.618,1,1.618",lKL:"0,0.236,0.382,0.5,0.618,0.786,1,1.272,1.618,2.618",lICT:"0,0.5,0.618,0.705,0.786,1,1.272,1.618",
    zE:"0.618-0.786",zSK:"0.5-0.618",zKL:"0.618-0.786",zICT:"0.62-0.79",zone:true,cZone:"#ff9800",zop:10,tp:"line",dirCol:true,cLong:"#00c48c",cShort:"#ff1744",cOther:"#b0bec5",lab:true},
  ms:{on:false,n:3,labels:true,cUp:"#3ccf8a",cDn:"#ff6b5e"},
  tl:{on:true,n:1,cSup:"#ffeb3b",cRes:"#9c27b0"},
  sr:{on:false,col:"#8d99ab",op:14},
  vp:{on:false,range:"vis",rows:60,va:70,hist:true,cVA:"#64b5f6",cPOC:"#ba68c8"},
  liq:{on:false,n:5,cBull:"#2979ff",cBear:"#e91e63"},
  ob:{on:false,n:3,cBull:"#3ccf8a",cBear:"#ff6b5e",op:13},
  lsob:{on:false,n:10,pv:5,tief:50,dead:false,sig:true,cBull:"#2979ff",cBear:"#e91e63",op:15},
  fvg:{on:false,n:4,shrink:true,dir:"both",cBull:"#3ccf8a",cBear:"#ff6b5e",op:16},
  boxes:{mode:"short",n:20},
  ma1:{on:false,type:"EMA",len:21,col:"#ffeb3b"},
  ma2:{on:false,type:"EMA",len:50,col:"#ff9800"},
  ma3:{on:false,type:"SMA",len:200,col:"#e91e63"},
  vwap:{on:false,anchor:"D",col:"#b388ff"},
  bb:{on:false,len:20,mult:2,col:"#5b9bff"},
  vol:{on:false},
  rsic:{on:false,len:14,hi:80,lo:20,cHi:"#ffeb3b",cLo:"#e040fb"},
// Einzel-Kacheln: Teile der großen Indikatoren einzeln einschalten (Live-Chart)
solo:{pK:false,pC:false,pT:true,pS:false,pR:true,pH:false,pV:true,pM:false,sB:false,sI:false,fT:true,fC:false,fR:true,fS:true},
// Jens Rabe Academy – Indicator 1
jra:{on:false,dday:true,clx:true,w52:true,e10:true,e21:true,s30:true,s40:true,s50:true,s150:true,s200:true,lbl:true,e10A:"EMA",e10L:10,e10C:"#000000",e21A:"EMA",e21L:21,e21C:"#4caf50",s30A:"SMA",s30L:30,s30C:"#2962ff",s40A:"SMA",s40L:40,s40C:"#ffeb3b",s50A:"SMA",s50L:50,s50C:"#ff9800",s150A:"SMA",s150L:150,s150C:"#9c27b0",s200A:"SMA",s200L:200,s200C:"#f23645"},
  rsi:{on:false,len:14,hi:80,lo:20,div:true,col:"#b388ff",cDivUp:"#00e5ff",cDivDn:"#ff4081"},
  macd:{on:false,f:12,s:26,sig:9,cM:"#5b9bff",cS:"#ff9800"},
  // Kaufdruck je Börse (Multi-Exchange-CVD): Market-Käufe minus Market-Verkäufe in USD, aufaddiert ab dem letzten Zurücksetzen
  mcvd:{on:false,reset:"tag",spot:true,perp:true,bin:true,byb:true,okx:true,cb:true,sig:true,tbl:true,tblPos:"or",tblSz:"klein",cBin:"#f0b90b",cByb:"#c08a4b",cOkx:"#b0b8c4",cCb:"#2f7bff"},
  risk:{on:false,table:true,step:0.1,price:true,share:true,pos:"or",gr:"klein",warm:365},
  heat:{on:true,len:20,table:true,tabOrt:"or",tabGr:"klein",cBg:"#000000",cTxt:"#ffffff",kerzen:false},
  bwi:{on:false,pivLen:10,zz:true,autoPv:true,skOn:true,bMin:0.5,bTrack:true,structSel:"gross",showKorr:true,korrStr:"0.5; 0.559; 0.618; 0.667; 0.786; 0.882",korrBars:5,ext1:1.618,ext2:2,showA:true,showInv:false,strict200:false,provOn:true,provR:2,show100:true,tolPct:2,
    bcOn:true,bcStr:"0.5; 0.559; 0.618; 0.667; 0.786; 0.882",gkOn:true,gkStr:"0.5; 0.559; 0.618; 0.667; 0.786; 0.882",keepBC:false,zoneLo:0.5,zoneHi:0.667,showFibPx:true,ewOn:false,ewABC:false,
    cBull:"#4caf50",cBear:"#f23645",zoneTr:85,cDone:"#ffffff",cZoneDone:"#2962ff",cRe:"#ff9800",cEwBull:"#2196f3",cEwBear:"#ff9800",cZZ:"#808080",extBars:30,
    tblOn:false,entStr:"0.5; 0.559; 0.618; 0.667",tPos:"ml",tOffX:0,tOffY:0,tSz:"klein",tBg:"#131722",tHdBg:"#2a2e39",tTxtC:"#ffffff",
    mtfOn:true,mtf0:"5m",mOn0:true,pv0:3,mtf1:"15m",mOn1:true,pv1:3,mtf2:"1h",mOn2:true,pv2:7,mtf3:"4h",mOn3:true,pv3:14,mtf4:"1d",mOn4:true,pv4:12,mtf5:"1w",mOn5:true,pv5:15,mtf6:"30m",mOn6:false,pv6:5,mtf7:"",mOn7:false,pv7:10,
    mTblOn:true,mPos:"or",mOffX:0,mOffY:3,mSz:"klein",
    riskOn:true,rView:"aktn",tE1:true,tE2:true,tE3:true,tE4:true,rMode:"risiko",rAmt:50,rSplit:"pro",rLev:25,rHiOn:true,cHiL:"#ff9800",rBoxOn:true,rBoxLen:15,rBoxSel:"auto",cMan:"#7e57c2",rInfo:"hover",mB1:false,mB2:false,mB3:false,mB4:false,r200:"neu",rPos:"ol",rOffX:0,rOffY:10,rSz:"klein",
    divOn:true,rsiLen:14,divPv:5,divHid:false,divMax:3,cDivBu:"#00e5ff",cDivBe:"#ff4081",rsiCol:true,rsiHi:80,cRsiHi:"#ffeb3b",rsiLo:20,cRsiLo:"#e040fb",
    swOn:true,swPv:10,swFrm:true,swWck:true,swLn:true,swMax:5,cSwBu:"#2979ff",cSwBe:"#e91e63"},
  bft:{on:false,qDiv:true,divAb:"5m",divBis:"1w",rsiLen:14,divPiv:5,divDist:60,divKeep:3,divHid:false,colDvU:"#00e5ff",colDvD:"#ff4081",rsiCol:true,rsiUp:80,colRUp:"#ffeb3b",rsiDn:20,colRDn:"#e040fb",qSweep:true,sweepAb:"5m",sweepBis:"1w",swKeep:5,swBox:true,swWick:true,swLine:true,colSwU:"#2979ff",colSwD:"#ffeb3b",qFib:true,qCnt:false,qGZ:true,qSwing:true,qBos:true,qCandle:true,pivMode:"auto",pivFix:10,pt0:"5m",po0:true,pp0:5,pt1:"15m",po1:true,pp1:10,pt2:"1h",po2:true,pp2:7,pt3:"4h",po3:true,pp3:14,pt4:"1d",po4:true,pp4:12,pt5:"1w",po5:true,pp5:15,pt6:"30m",po6:false,pp6:5,pt7:"2h",po7:false,pp7:10,pt8:"12h",po8:false,pp8:12,srcMode:"docht",nBos:3,trConf:"choch",warnOn:true,
    dirMode:"trend",extMode:"ziel",fibRev:false,lnStart:"ende",extR:20,showAnc:true,lnW:1,stRet:"s",stExt:"d",colAnc:"#b2b5be",
    lo0:false,lc0:"#787b86",lo1:false,lc1:"#f23645",lo2:false,lc2:"#ff9800",lo3:true,lc3:"#ffffff",lo4:true,lc4:"#ffffff",lo5:true,lc5:"#089981",lo6:true,lc6:"#26a69a",lo7:true,lc7:"#ffffff",lo8:true,lc8:"#ffffff",lo9:false,lc9:"#787b86",lo10:false,lc10:"#9c27b0",lo11:false,lc11:"#ab47bc",lo12:true,lc12:"#7e57c2",lo13:false,lc13:"#5c6bc0",lo14:true,lc14:"#2962ff",lo15:false,lc15:"#f06292",lo16:false,lc16:"#ec407a",lo17:false,lc17:"#f23645",lo18:false,lc18:"#e91e63",lo19:false,lc19:"#880e4f",lo20:false,lc20:"#ffeb3b",lo21:false,lc21:"#b2b5be",lo22:false,lc22:"#b2b5be",lv20:0.705,lv21:1.5,lv22:-0.272,
    dispMode:"l",boxTr:90,gzA:0.618,gzB:0.667,gzCol:"#ffd700",gzTr:80,lblMode:"pp",lblPos:"r",lblOff:0,lblSize:"klein",cntStr:"0.5, 0.618, 0.786",cntCol:"#b2b5be",cntTr:40,cntLbl:true,
    colBull:"#4caf50",colBear:"#f23645",swSize:"klein",cMode:"struktur",haConf:2,stFac:3,stLen:10,emaLen:50,cDraw:"eigen",hollow:"aus",
    shortMd:"voll",vpOff:25,tlOff:50,
    qVP:true,vpAb:"5m",vpBis:"1w",vpRows:60,vpVA:70,vp1On:true,vp1Per:"vwoche",vp1Col:"#4fc3f7",vp1W:2,vp1St:"s",vp2On:true,vp2Per:"vtag",vp2Col:"#ff9800",vp2W:1,vp2St:"d",vp3On:true,vp3Per:"monat",vp3Col:"#1e88e5",vp3W:2,vp3St:"d",vp4On:false,vp4Per:"vmonat",vp4Col:"#0d47a1",vp4W:3,vp4St:"s",
    pocOn:true,pocPer:"tag",pocCol:"#9c27b0",pocW:2,pocSt:"s",vpLbl:true,vpPrc:true,vpSz:"normal",vpTbl:false,vpTPos:"um",vpTSz:"klein",
    qTL:true,tlAb:"5m",tlBis:"1w",tlSrc:"koerper",tlLen:12,tlColS:"#ffeb3b",tlColR:"#9c27b0",tl0On:true,tl0W:3,tl0St:"s",tl1On:true,tl1W:1,tl1St:"d",tl2On:true,tl2W:2,tl2St:"d",tl3On:true,tl3W:2,tl3St:"p",tl4On:true,tl4W:3,tl4St:"p",tlLbl:"an",tlPrc:true,tlSz:"normal",
    qMA:false,maAb:"5m",maBis:"1w",maBars:1500,maLbl:true,maSz:"winzig",ma1On:true,ma1Typ:"EMA",ma1Len:21,ma1Tf:"",ma1Col:"#ffeb3b",ma1W:1,ma2On:true,ma2Typ:"EMA",ma2Len:50,ma2Tf:"",ma2Col:"#ff9800",ma2W:1,ma3On:true,ma3Typ:"SMA",ma3Len:200,ma3Tf:"",ma3Col:"#f06292",ma3W:2,
    qGC:true,gcAb:"4h",gcBis:"1w",gcColU:"#ffd700",gcColD:"#b2b5be",bmOn:false,bmCol:"#26a69a",qVW:false,vwAb:"15m",vwBis:"4h",vwDOn:true,vwDCol:"#ab47bc",vwDW:2,vwDN:3,vwWOn:true,vwWCol:"#2962ff",vwWW:2,vwWN:2,
    qSR:true,srAb:"4h",srBis:"1w",srLen:10,srMaxP:40,srWid:0.3,srMinT:2,srN:1,srExt:20,srCol:"#787b86",srTr:90,srLbl:true,srSz:"normal",swLen:10,
    qFVG:false,fvgAb:"1h",fvgBis:"1w",fvMin:0.3,fvTrend:true,fvN:2,fvCut:true,fvCE:true,fvColU:"#4caf50",fvColD:"#f23645",fvTr:85,
    qOB:false,obAb:"4h",obBis:"1w",obSrc:"docht",obLook:20,obN:2,obHideT:false,obMT:true,obColU:"#00897b",obColD:"#e65100",obTr:80,
    qRisk:false,rkAb:"1m",rkBis:"1w",rkStep:0.1,rkPos:"ul",rkSz:"klein",rkTime:true,rkBar:false,
    colUp:"#4caf50",colUpB:"#4caf50",colUpW:"#4caf50",colDn:"#f8bbd0",colDnB:"#f8bbd0",colDnW:"#f8bbd0",colNeu:"#787b86",colNeuB:"#787b86",colNeuW:"#787b86"},
  bsi:{on:false,view:"eigen",mRetr:true,mExt:true,mZone:true,mLbl:true,mBias:true,mIM:true,mFvg:false,mLs:false,mLsTbl:false,mLsSig:false,mVp:true,mMs:true,mMa:false,
    lookback:100,smooth:5,dir:"auto",preset:"sk",bsR1v:0,bsR1c:"#787b86",bsR1s:"E SK KL ICT",bsR2v:0.236,bsR2c:"#787b86",bsR2s:"KL",bsR3v:0.382,bsR3c:"#b0bec5",bsR3s:"KL",bsR4v:0.5,bsR4c:"#ffeb3b",bsR4s:"E SK KL ICT",bsR5v:0.618,bsR5c:"#4caf50",bsR5s:"E SK KL ICT",bsR6v:0.559,bsR6c:"#ffffff",bsR6s:"SK",bsR7v:0.705,bsR7c:"#ffb300",bsR7s:"ICT",bsR8v:0.786,bsR8c:"#ffc400",bsR8s:"E KL ICT",bsR9v:0.882,bsR9c:"#4caf50",bsR9s:"E",bsR10v:1,bsR10c:"#388e3c",bsR10s:"E SK KL ICT",bsE1v:1.272,bsE1c:"#4fa3ff",bsE1s:"KL ICT",bsE2v:1.809,bsE2c:"#4fa3ff",bsE2s:"",bsE3v:1.618,bsE3c:"#2962ff",bsE3s:"E SK KL ICT",bsE4v:2,bsE4c:"#7c4dff",bsE4s:"",bsE5v:2.618,bsE5c:"#aa00ff",bsE5s:"KL",dirCol10:true,cL10:"#00c48c",cS10:"#ff1744",tpStyle:"linie",
    showZone:true,z_eigen:"0.618-0.786",z_sk:"0.5-0.618",z_kl:"0.618-0.786",z_ict:"0.62-0.79",z_alle:"0.618-0.786",zoneCol:"#ff9800",zoneTr:90,zoneW:1,showLabels:true,lblOff:3,lblSz:"klein",lblBg:"#000000",
    showTbl:true,tf1:"5m",tf2:"15m",tf3:"1h",tf4:"4h",tf5:"1d",emaF:21,emaS:50,
    fvgOn:true,fvgBu:true,fvgBuF:"#9e9e9e",fvgBuB:"#e0e0e0",fvgBe:true,fvgBeF:"#b71c1c",fvgBeB:"#f48fb1",fvgFillTr:90,fvgMin:"atr",fvgMinV:1,fvgTrend:false,fvgMax:15,fvgExt:"akt",fvgLen:10,fvgFill:"voll",fvgShrink:true,fvgDone:"del",fvgDoneCol:"#808080",
    fvgBrdW:1,fvgBrdSt:"s",fvgMid:true,fvgMidCol:"#808080",fvgMidSt:"d",fvgTxt:true,fvgTxtSz:"klein",fvgSize:true,fvgSizeU:"pa",
    lsOn:true,lsBu:true,lsBuF:"#4caf50",lsBuB:"#4caf50",lsBe:true,lsBeF:"#ff6d00",lsBeB:"#ef5350",lsFillTr:85,lsApCol:"#ffeb3b",lsPiv:3,lsColor:true,lsBack:false,lsWick:0,lsTrend:false,lsExt:"akt",lsLen:30,lsObMode:"extrem",lsExtLook:5,lsMax:10,lsMaxAge:300,
    lsBody:30,lsWickP:100,lsRej:40,lsMulti:false,lsWon:"del",lsDone:"del",lsTxt:true,rkMode:"klein",rkArrows:true,rkLines:true,rkTbl:true,rkTblPos:"um",rkCash:20,rkSl:"rej",rkMaxSl:3,rkTol:0.2,rkFee:0.1,rkLinesLen:15,rkKeep:5,
    ta1m:false,ta3m:false,ta5m:true,ta15m:true,ta30m:true,ta1h:true,ta2h:true,ta4h:true,ta1d:true,ta1w:true,lsScope:"sig",
    vpOn:true,vpMode:"sicht",vpPer:"1w",vpWhich:"akt",vpFrom:"2026-08-20",vpTo:"2030-12-31",vpRows:1000,vpVA:70,vpMaxB:3000,vpPos:"preis",vpWidth:55,vpOff:30,vpSplit:false,vpColUp:"#26a69a",vpColDn:"#ef5350",vpColN:"#78909c",vpOutTr:85,
    vpPoc:true,vpPocC:"#9c27b0",vpVa:true,vpVahC:"#90caf9",vpValC:"#ce93d8",vpExtR:true,vpZone:true,vpZoneC:"#90caf9",vpLbl:true,vplSz:"normal",vplPos:"profil",vplOffX:0,vplVert:"ueber",vplCont:"np",vplPer:true,vplOwn:false,vplTxtC:"#ffffff",vpaTxt:true,
    msOn:true,msLen:5,msLbl:true,msKeep:6,msBos:true,msBosTxt:false,msCh:true,msLnKeep:6,msEq:true,msEqTol:0.15,msSw:true,msInt:false,msIntLen:2,msBullC:"#26a69a",msBearC:"#ef5350",msNeuC:"#b0bec5",msSz:"winzig",msTbl:true,
    maOn:true,maBars:1500,maLbl:true,maSz:"winzig",m1On:true,m1T:"EMA",m1Len:21,m1Tf:"",m1Col:"#ffeb3b",m1W:1,m2On:true,m2T:"EMA",m2Len:50,m2Tf:"",m2Col:"#ff9800",m2W:1,m3On:true,m3T:"SMA",m3Len:200,m3Tf:"",m3Col:"#e91e63",m3W:2,
    gcOn:true,bmOn:false,bmCol:"#00bcd4",vwDOn:true,vwDCol:"#ab47bc",vwDN:3,vwWOn:true,vwWCol:"#5c6bc0",vwWN:2,ckOn:true,ckGood:5,ckMid:3,imOn:true,imPos:"ul",imSz:"winzig",imScore:"B",imThr:3},
  bps:{on:false,mK:false,mC:false,mT:true,mS:false,mR:true,mH:true,mV:true,mM:true,kPre:"eigen",tfMin:"15m",lbMode:"kurz",lbSz:"normal",lbPr:true,
    kTrend:"ema",kTrLen:20,kZone:"swing",kZoneLen:10,kSide:true,kAdx:18,kVolF:false,kVolX:1.2,kConf:"sofort",kRules:true,kWick:5,kMinAtr:0.5,kDoji:10,kWickX:2,kTail:15,kTxt:"kurz",kSz:"winzig",kBull:"#26a69a",kBear:"#ef5350",kMax:100,
    twTol:0.15,wkMin:30,awMin:5,awMax:20,
    bH:true,bIH:true,bDD:true,bST:false,bMS:true,bMDS:true,b3W:false,b3L:true,bEN:true,bTB:true,bAW:true,bPL:false,bHA:false,bKI:false,bMB:false,
    sHM:true,sSS:true,sGD:true,sST:false,sES:true,sEDS:true,s3B:false,s3L:true,sEN:true,sTT:true,sRW:true,sDC:false,sHA:false,sKI:false,sMB:false,
    cPiv:8,cFlat:0.03,cPar:0.03,cMinH:2.5,cPole:3,cPoleLen:15,cEq:0.5,cHs:1,cMaxAge:100,cLate:true,cVolF:false,cVolX:1.5,sfpMin:0.1,
    pTri:false,pWed:true,pFlag:true,pPen:false,pRect:false,pDT:true,pTT:true,pHS:true,pSFP:false,cForm:true,cTgt:true,cBull:"#26a69a",cBear:"#ef5350",cNeu:"#b0bec5",cTxt:"kurz",cSz:"winzig",cKeep:2,cFade:30,cNoOv:true,cTrF:false,cTrLen:200,
    cFSt:"d",cBSt:"s",cTSt:"p",cTExt:20,cLbl:false,gzM:"0b",gzS:"0b",gzP:"0b",gzO:"r",
    tPiv:8,tMinT:3,tTouch:0.3,tClose:0.1,tMaxLen:300,tBrk:0.1,tVolF:false,tVolX:1.5,tRetB:20,tRetTol:0.2,tSfpMin:0.1,tSrc:"docht",
    tSup:true,tRes:true,tSfp:false,tSupC:"#9598a1",tResC:"#9598a1",tW:1,tSt:"s",tBSt:"p",tExt:0,tLbl:false,tDup:true,gtM:"0b",gtS:"0b",gtP:"0b",gtO:"r",tLSz:"winzig",tKeep:1,tHide:true,
    t2On:false,t2Piv:20,t2MinT:2,t2C:"#b8a14a",t2W:1,t2St:"s",t2BSt:"p",t2Ext:0,g2M:"0b",g2S:"0b",g2P:"0b",g2O:"r",
    zPiv:10,zLook:400,zWid:0.6,zMinT:3,zMax:5,zSupC:"#787b86",zResC:"#787b86",zInC:"#787b86",zNear:"near",zTxt:true,zBord:"kein",
    rLen:20,rMult:3,rBack:true,rBackMax:200,rGrow:true,rGrowTol:0.5,rMode:"x",rKeep:10,rCol:"#2962ff",rTr:82,rMidC:"#2962ff",rBSt:"s",rMSt:"d",grM:"0b",grS:"0b",grP:"0b",grO:"r",rImp:1.5,rFa:true,rFaB:30,rFaC:"#ff9800",
    hTf:"1d",hCol:"#5c6bc0",hW:1,hSt:"s",hExt:10,ghM:"0b",ghS:"0b",ghP:"0b",ghO:"r",
    mPiv:8,mCnt:12,mSrc:"koerper",mSup:true,mRes:true,mSupC:"#ffeb3b",mResC:"#9c27b0",mLbl:false,gmM:"voll",gmS:"normal",gmP:"0b",gmO:"r",
    m1On:true,m1St:"s",m1W:3,m1Ext:20,m2On:true,m2Tf:"1h",m2St:"d",m2W:1,m2Ext:20,m3On:true,m3Tf:"4h",m3St:"d",m3W:2,m3Ext:20,m4On:true,m4Tf:"1d",m4St:"p",m4W:2,m4Ext:20,m5On:true,m5Tf:"1w",m5St:"p",m5W:3,m5Ext:20,
    tbOn:true,tbPos:"ml",tbSz:"klein",tbMax:30,
    vpRows:60,vpVA:70,vpExt:15,vpStep:8,vpX:30,vpConf:true,vpConfTol:0.05,vpFillT:92,
    v1On:true,v1Per:"vwoche",v1Fill:false,v1Col:"#64b5f6",v1W:2,v1St:"s",v1M:"voll",v1S:"normal",v1P:"0b",v1O:"r",
    v2On:true,v2Per:"vtag",v2Fill:false,v2Col:"#ffb74d",v2W:1,v2St:"d",v2M:"voll",v2S:"normal",v2P:"0b",v2O:"r",
    v3On:true,v3Per:"monat",v3Fill:false,v3Col:"#1e88e5",v3W:3,v3St:"s",v3M:"voll",v3S:"normal",v3P:"0b",v3O:"r",
    v4On:false,v4Per:"2w",v4Fill:false,v4Col:"#64b5f6",v4W:2,v4St:"d",v4M:"0b",v4S:"0b",v4P:"0b",v4O:"r",
    vcOn:true,vcPer:"tag",vcCol:"#ce93d8",vcW:2,vcSt:"p",vcM:"voll",vcS:"normal",vcP:"0b",vcO:"r",
    vtOn:true,vtPos:"um",vtSz:"klein",vtPoc:true,vtLage:true},
  bod:{on:true,modus:"oi",cvdReset:"nie",kerzen:false,grau:true,marker:false,markerSig:true,sigLen:20,sigMult:1.5,bezug:"k",n:20,stunden:24,extrem:3,lageLen:100,tab:true,erw:true,tabOrt:"ur",tabGr:"klein",tabAbst:0,tabSchritt:1.5,
    fL:"#4caf50",fSQ:"#ff9800",fS:"#ffeb3b",fLQ:"#e91e63",fKauf:"#4caf50",fVerk:"#f23645"}
};
const clone=o=>JSON.parse(JSON.stringify(o));
// Einstellungen kommen auch aus Teilen-Links und altem Speicher: nur Werte passender Art übernehmen
// (Farbe bleibt Farbe, Zahl bleibt Zahl, kein HTML in Texten) – sonst könnte ein Link fremden Code einschleusen oder den Chart lahmlegen
const HEXC=/^#[0-9a-f]{6}$/i,cfgTxt=v=>v.replace(/[<>"'`&]/g,"").slice(0,300);
function cfgVal(def,v){const td=typeof def,tv=typeof v;if(v==null||tv==="object"||tv==="function")return def;
  if(td==="boolean")return tv==="boolean"?v:!!v;
  if(td==="number")return(tv==="number"||(tv==="string"&&v.trim()!==""))&&isFinite(+v)?v:def;
  if(td==="string"&&HEXC.test(def))return HEXC.test(String(v))?String(v):def;
  return tv==="string"?cfgTxt(v):tv==="number"&&isFinite(v)?v:tv==="boolean"?v:def}
function withDefaults(cfg){const out=clone(DEF);if(cfg)for(const k in cfg)if(out[k]&&cfg[k]&&typeof cfg[k]==="object")for(const p of Object.keys(cfg[k])){const v=cfg[k][p];
    if(p in DEF[k])out[k][p]=cfgVal(DEF[k][p],v);else if(v!=null&&typeof v!=="object"&&typeof v!=="function")out[k][p]=typeof v==="string"?cfgTxt(v):v}
  // Pattern Scanner ersetzt die alten automatischen Trendlinien/Zonen
  if(cfg&&!cfg.bps)out.bps.on=!!(cfg.tl&&cfg.tl.on!==false||cfg.sr&&cfg.sr.on);out.tl.on=false;out.sr.on=false;return out}


// ---------- Dynamische Fibonacci (wie BSI v2.26) ----------
// Höchstes Hoch / tiefstes Tief der letzten "lb" Kerzen; Richtung: ist das Hoch neuer -> Long. Jedes Level per EMA geglättet.
const DFCOL={"0":"#787b86","0.236":"#787b86","0.382":"#b0bec5","0.5":"#ffeb3b","0.559":"#ffffff","0.618":"#4caf50","0.705":"#ffb300","0.786":"#ffc400","0.882":"#4caf50","1":"#388e3c",
  "1.272":"#4fa3ff","1.618":"#2962ff","1.809":"#4fa3ff","2":"#7c4dff","2.618":"#aa00ff"};
const parseLv=s=>String(s||"").split(/[;, ]+/).map(x=>parseFloat(x.replace(",","."))).filter(x=>isFinite(x));
function dfLevels(f){const sets={e:f.lE,sk:f.lSK,kl:f.lKL,ict:f.lICT};let lv=f.set==="all"?[].concat(...Object.values(sets).map(parseLv),[1.809,2]):parseLv(sets[f.set]||f.lSK);
  lv=[...new Set(lv.map(x=>+x.toFixed(4)))].sort((a,b)=>a-b);const zs={e:f.zE,sk:f.zSK,kl:f.zKL,ict:f.zICT,all:f.zE}[f.set]||f.zSK,z=String(zs||"").split(/\s*[-–\/]\s*|\s+/).map(x=>parseFloat(x.replace(",","."))).filter(x=>isFinite(x));
  return{lv,zone:z.length>=2?[z[0],z[1]]:null}}
function dynFib(k,f){const n=k.length,lb=Math.max(10,Math.min(5000,+f.lb||100)),sm=Math.max(1,+f.sm||5),al=2/(sm+1),{lv,zone}=dfLevels(f);
  const W=Math.min(lb,n),start=W-1;if(n<W||n<10)return null;
  const all=zone?lv.concat(zone):lv,v=all.map(()=>new Array(n).fill(null)),longA=new Array(n).fill(null),prev=all.map(()=>null);
  for(let i=start;i<n;i++){let hh=-Infinity,ll=Infinity,hi=0,li=0;for(let j=i-W+1;j<=i;j++){if(k[j].h>=hh){hh=k[j].h;hi=j}if(k[j].l<=ll){ll=k[j].l;li=j}}
    const isL=f.dir==="long"?true:f.dir==="short"?false:hi>=li,rng=hh-ll;longA[i]=isL;
    all.forEach((r,q)=>{const raw=r<=1?(isL?hh-rng*r:ll+rng*r):(isL?ll+rng*r:hh-rng*r);prev[q]=prev[q]==null?raw:al*raw+(1-al)*prev[q];v[q][i]=prev[q]})}
  return{lv,zone,v:v.slice(0,lv.length),zv:zone?v.slice(lv.length):null,isLong:longA,start}}

// ---------- Rechnen ----------
function sma(a,n){const o=new Array(a.length).fill(null);let s=0;for(let i=0;i<a.length;i++){s+=a[i];if(i>=n)s-=a[i-n];if(i>=n-1)o[i]=s/n}return o}
function ema(a,n){const o=new Array(a.length).fill(null),k=2/(n+1);let e=null,s=0,c=0;
  for(let i=0;i<a.length;i++){const v=a[i];if(v==null)continue;if(e===null){s+=v;c++;if(c===n){e=s/n;o[i]=e}continue}e=v*k+e*(1-k);o[i]=e}return o}
function atr(k,n=14){let s=0,c=0;for(let i=Math.max(1,k.length-n*3);i<k.length;i++){s+=Math.max(k[i].h-k[i].l,Math.abs(k[i].h-k[i-1].c),Math.abs(k[i].l-k[i-1].c));c++}return c?s/c:0}
function rsi(c,n){const o=new Array(c.length).fill(null);let ag=0,al=0;
  for(let i=1;i<c.length;i++){const d=c[i]-c[i-1],g=Math.max(d,0),l=Math.max(-d,0);
    if(i<=n){ag+=g;al+=l;if(i===n){ag/=n;al/=n;o[i]=al===0?100:100-100/(1+ag/al)}}
    else{ag=(ag*(n-1)+g)/n;al=(al*(n-1)+l)/n;o[i]=al===0?100:100-100/(1+ag/al)}}return o}
function macd(c,f,s,g){const ef=ema(c,f),es=ema(c,s);const m=c.map((_,i)=>ef[i]!=null&&es[i]!=null?ef[i]-es[i]:null);
  const sig=ema(m,g);return{m,sig,h:m.map((v,i)=>v!=null&&sig[i]!=null?v-sig[i]:null)}}
function vwap(k,anchor){const o=new Array(k.length).fill(null);let pv=0,vv=0,key=null;
  for(let i=0;i<k.length;i++){const d=k[i].t/864e5,kk=anchor==="W"?Math.floor((d+3)/7):Math.floor(d);if(kk!==key){key=kk;pv=0;vv=0}
    const tp=(k[i].h+k[i].l+k[i].c)/3,v=k[i].v||0;pv+=tp*v;vv+=v;o[i]=vv?pv/vv:tp}return o}
function bbands(c,n,m){const mid=sma(c,n),up=[],dn=[];for(let i=0;i<c.length;i++){if(mid[i]==null){up.push(null);dn.push(null);continue}
  let s=0;for(let j=i-n+1;j<=i;j++)s+=(c[j]-mid[i])**2;const sd=Math.sqrt(s/n);up.push(mid[i]+m*sd);dn.push(mid[i]-m*sd)}return{mid,up,dn}}
function rsiDiv(k,r,L=5,n=3){const lows=[],highs=[],out=[];
  for(let i=L;i<k.length-L;i++){let a=true,b=true;for(let j=i-L;j<=i+L;j++){if(j===i)continue;if(k[j].l<k[i].l)a=false;if(k[j].h>k[i].h)b=false}
    if(r[i]==null)continue;if(a)lows.push(i);if(b)highs.push(i)}
  for(let q=1;q<lows.length;q++){const a=lows[q-1],b=lows[q];if(b-a<=60&&k[b].l<k[a].l&&r[b]>r[a])out.push({t:1,a,b,pa:k[a].l,pb:k[b].l,ra:r[a],rb:r[b]})}
  for(let q=1;q<highs.length;q++){const a=highs[q-1],b=highs[q];if(b-a<=60&&k[b].h>k[a].h&&r[b]<r[a])out.push({t:-1,a,b,pa:k[a].h,pb:k[b].h,ra:r[a],rb:r[b]})}
  return out.sort((x,y)=>x.b-y.b).slice(-n)}
function mstruct(k,pv,L){const st=G.structure(k,pv,L),lab=[];let lh=null,ll=null;
  pv.ph.forEach(p=>{lab.push({i:p.i,p:p.p,t:lh==null?"H":p.p>lh?"HH":"LH",up:1});lh=p.p});
  pv.pl.forEach(p=>{lab.push({i:p.i,p:p.p,t:ll==null?"L":p.p>ll?"HL":"LL",up:0});ll=p.p});
  let tr=0;const ev=st.ev.map(e=>{const x={...e,ch:tr!==0&&tr!==e.d};tr=e.d;return x});
  return{trend:st.trend,flip:st.flip,lab,ev}}
function tlines(k,pv,n){const last=k.length-1,out=[];
  const find=(ps,sup)=>{const P=ps.slice(-12),res=[];
    for(let j=P.length-1;j>=1&&res.length<n;j--){for(let i=0;i<j;i++){const a=P[i],b=P[j];if(sup?b.p<=a.p:b.p>=a.p)continue;
        const sl=(b.p-a.p)/(b.i-a.i);let ok=true;
        for(let m=a.i+1;m<=last;m++){const y=a.p+sl*(m-a.i);if(sup?k[m].c<y*0.999:k[m].c>y*1.001){ok=false;break}}
        if(ok&&a.p+sl*(last-a.i)>0){if(!res.some(r=>r.a.i===a.i))res.push({a,b,sl,sup});break}}}
    return res};
  return[...find(pv.pl,true),...find(pv.ph,false)]}
function vprofile(k,from,to,rows,va){rows=Math.max(5,Math.min(2000,Math.round(+rows)||60));va=Math.max(1,Math.min(100,+va||70));from=Math.max(0,from);to=Math.min(k.length-1,to);let lo=Infinity,hi=-Infinity;
  for(let i=from;i<=to;i++){if(k[i].l<lo)lo=k[i].l;if(k[i].h>hi)hi=k[i].h}
  if(!(hi>lo))return null;const step=(hi-lo)/rows,b=new Array(rows).fill(0);
  for(let i=from;i<=to;i++){const x=k[i],v=x.v||0;if(!v)continue;const r0=Math.max(0,Math.min(rows-1,Math.floor((x.l-lo)/step))),r1=Math.max(0,Math.min(rows-1,Math.floor((x.h-lo)/step)));
    const per=v/(r1-r0+1);for(let r=r0;r<=r1;r++)b[r]+=per}
  let poc=0;b.forEach((v,i)=>{if(v>b[poc])poc=i});const tot=b.reduce((a,c)=>a+c,0);if(!tot)return null;
  let a=poc,z=poc,acc=b[poc];while(acc<tot*va/100&&(a>0||z<rows-1)){const up=z<rows-1?b[z+1]:-1,dn=a>0?b[a-1]:-1;if(up>=dn){z++;acc+=b[z]}else{a--;acc+=b[a]}}
  return{lo,step,b,poc,max:b[poc],a,z,pocP:lo+(poc+0.5)*step,vah:lo+(z+1)*step,val:lo+a*step,from,to}}
function srzones(k,pv,at){const pts=[...pv.ph.slice(-40),...pv.pl.slice(-40)].sort((a,b)=>a.p-b.p);const tol=at*0.6,z=[];let cur=null;
  pts.forEach(q=>{if(cur&&q.p-cur.hi<=tol){cur.hi=q.p;cur.n++;cur.i=Math.min(cur.i,q.i)}else{if(cur)z.push(cur);cur={lo:q.p,hi:q.p,n:1,i:q.i}}});if(cur)z.push(cur);
  return z.filter(x=>x.n>=2).map(x=>({lo:x.lo-tol*0.25,hi:x.hi+tol*0.25,n:x.n,i:x.i}))}
function sweeps(k,pv,n){const out=[];
  pv.ph.forEach(p=>{for(let j=p.i+1;j<k.length;j++)if(k[j].h>p.p){if(k[j].c<p.p)out.push({t:-1,i:j,lvl:p.p,from:p.i});break}});
  pv.pl.forEach(p=>{for(let j=p.i+1;j<k.length;j++)if(k[j].l<p.p){if(k[j].c>p.p)out.push({t:1,i:j,lvl:p.p,from:p.i});break}});
  return out.sort((a,b)=>a.i-b.i).slice(-n)}
// FVG (ICT): Lücke zwischen Docht Kerze 1 und Docht Kerze 3. Teilweise gefüllt = Box wird kleiner, ganz gefüllt = weg.
function fvgs(k,n,at,shrink,dir){const out=[];
  for(let i=2;i<k.length;i++){if(dir!=="bear"&&k[i].l>k[i-2].h&&k[i].l-k[i-2].h>at*0.15)out.push({t:1,i:i-1,top:k[i].l,bot:k[i-2].h,top0:k[i].l,bot0:k[i-2].h});
    else if(dir!=="bull"&&k[i].h<k[i-2].l&&k[i-2].l-k[i].h>at*0.15)out.push({t:-1,i:i-1,top:k[i-2].l,bot:k[i].h,top0:k[i-2].l,bot0:k[i].h})}
  return out.filter(f=>{for(let j=f.i+2;j<k.length;j++){if(f.t===1){if(k[j].l<=f.bot)return false;if(shrink&&k[j].l<f.top)f.top=k[j].l}
      else{if(k[j].h>=f.top)return false;if(shrink&&k[j].h>f.bot)f.bot=k[j].h}}
    f.fill=Math.round((1-(f.top-f.bot)/(f.top0-f.bot0))*100);return true}).slice(-n)}

function orderBlocks(k,ev,n){const out=[];
  ev.forEach(e=>{const a=e.piv.i,b=e.bar;if(b-a<2)return;let m=a;
    for(let j=a;j<=b;j++)if(e.d===1?k[j].l<k[m].l:k[j].h>k[m].h)m=j;
    let ob=-1;for(let j=m;j>=Math.max(a,m-6);j--){if(e.d===1?k[j].c<k[j].o:k[j].c>k[j].o){ob=j;break}}if(ob<0)ob=m;
    out.push({t:e.d,i:ob,top:k[ob].h,bot:k[ob].l,conf:b})});
  return out.filter(o=>{for(let j=o.conf+1;j<k.length;j++)if(o.t===1?k[j].c<o.bot:k[j].c>o.top)return false;return true}).slice(-n)}
// LSOB nach Anleitung (Liquidity Sweep Orderblock):
// 1. Sweep: Kerze geht mit dem Docht über das letzte bestätigte Swing-Hoch (Short) bzw. unter das letzte Swing-Tief (Long) – gleich hoch reicht nicht (Equal Highs)
// 2. danach 2 entgegengesetzte Kerzen (Short: 2 rote, Long: 2 grüne), die nicht über das Sweep-Hoch hinausgehen
// 3. Orderblock = ganze Sweep-Kerze (Hoch bis Tief), läuft nach rechts
// 4. Preis kommt zurück: Docht rein und Schluss nicht zu tief drin = gültig (Signal bei der ersten Ablehnung), Zone bleibt bestehen.
//    Ungültig (Zone verschwindet wie bei TradingView): Schluss jenseits der Zone, Docht über die Zone (neuer Sweep), Schluss zu tief in der Zone.
//    Die laufende Kerze zählt weder als Gegenkerze noch als Signal (sonst käme und ginge der Kasten); nur ein Docht über die Zone gilt sofort.
function openBar(k,tf){const n=k.length;if(n<3)return false;let st=Infinity;for(let i=Math.max(1,n-6);i<n;i++)st=Math.min(st,k[i].t-k[i-1].t);if(tf==="1M"){const d=new Date(k[n-1].t);return Date.now()<Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)}return Date.now()<k[n-1].t+st}
function lsobs(k,L,c,live){const n=k.length,nc=live?n-1:n,pv=G.pivots(k,L),deep=Math.max(5,Math.min(100,+c.tief||50))/100,out=[];
  // mH/mL: höchstes Hoch bzw. tiefstes Tief seit dem letzten Swing-Punkt – nur eine Kerze, die darüber hinausgeht, holt noch Liquidität ab
  let hi=0,li=0,lH=null,lL=null,mH=-Infinity,mL=Infinity;const PH=pv.ph.slice().sort((a,b)=>a.i-b.i),PL=pv.pl.slice().sort((a,b)=>a.i-b.i);
  for(let i=1;i<nc-2;i++){
    while(hi<PH.length&&PH[hi].i+L<i){const p=PH[hi++];lH=p.p;mH=-Infinity;for(let j=p.i+1;j<i;j++)mH=Math.max(mH,k[j].h)}
    while(li<PL.length&&PL[li].i+L<i){const p=PL[li++];lL=p.p;mL=Infinity;for(let j=p.i+1;j<i;j++)mL=Math.min(mL,k[j].l)}
    const q=k[i],sH=lH!=null&&q.h>Math.max(lH,mH),sL=lL!=null&&q.l<Math.min(lL,mL);mH=Math.max(mH,q.h);mL=Math.min(mL,q.l);
    const a=k[i+1],b=k[i+2];
    if(sH&&a.c<a.o&&b.c<b.o&&a.h<=q.h&&b.h<=q.h)out.push({t:-1,i,top:q.h,bot:q.l,conf:i+2});
    if(sL&&a.c>a.o&&b.c>b.o&&a.l>=q.l&&b.l>=q.l)out.push({t:1,i,top:q.h,bot:q.l,conf:i+2})}
  for(const o of out){const rg=o.top-o.bot;
    for(let j=o.conf+1;j<n;j++){const q=k[j];
      if(j>=nc){if(o.t===-1?q.h>o.top:q.l<o.bot){o.end=j;o.why="neuer Sweep"}break}
      if(o.t===-1){if(q.h<o.bot)continue;
        if(q.c>o.top){o.end=j;o.why="nicht respektiert";break}if(q.h>o.top){o.end=j;o.why="neuer Sweep";break}
        if(q.c>o.bot+deep*rg){o.end=j;o.why="zu tief rein";break}if(o.sig==null)o.sig=j}
      else{if(q.l>o.top)continue;
        if(q.c<o.bot){o.end=j;o.why="nicht respektiert";break}if(q.l<o.bot){o.end=j;o.why="neuer Sweep";break}
        if(q.c<o.top-deep*rg){o.end=j;o.why="zu tief rein";break}if(o.sig==null)o.sig=j}}}
  const N=Math.max(1,+c.n||10),act=out.filter(o=>o.end==null).slice(-N);
  return c.dead?out.filter(o=>o.end!=null).slice(-N).concat(act).sort((a,b)=>a.i-b.i):act}
function compute(k,cfg,tf,ext){const L=cfg.pivot.auto?(PIV[tf]||10):Math.max(2,+cfg.pivot.len||10),c=k.map(x=>x.c),I={L,n:k.length};
  if(k.length<2*L+10)return I;
  const pv=G.pivots(k,L);I.pv=pv;I.atr=atr(k);
  if(cfg.dfib.on)I.dfib=dynFib(k,cfg.dfib);
  I.ma=[1,2,3].map(q=>{const m=cfg["ma"+q];if(!m.on)return null;const len=Math.max(1,+m.len||20);return{v:(m.type==="EMA"?ema:sma)(c,len),col:m.col,lab:m.type+" "+len}});
  if(cfg.vwap.on)I.vwap=vwap(k,cfg.vwap.anchor);
  if(cfg.bb.on)I.bb=bbands(c,Math.max(2,+cfg.bb.len||20),+cfg.bb.mult||2);
  if(cfg.rsi.on){I.rsi=rsi(c,Math.max(2,+cfg.rsi.len||14));if(cfg.rsi.div)I.div=rsiDiv(k,I.rsi,5,3)}
  if(cfg.macd.on)I.macd=macd(c,+cfg.macd.f||12,+cfg.macd.s||26,+cfg.macd.sig||9);
  I.ms=mstruct(k,pv,L);
  try{I.gz=G.analyzeStd(k,L)}catch(e){}
  if(cfg.sk.on)try{I.sk=G.analyzeSK(k,L)}catch(e){}
  if(cfg.tl.on)I.tl=tlines(k,pv,Math.max(1,+cfg.tl.n||1));
  if(cfg.sr.on)I.sr=srzones(k,pv,I.atr);
  if(cfg.liq.on)I.liq=sweeps(k,pv,Math.max(1,+cfg.liq.n||5));
  if(cfg.fvg.on)I.fvg=fvgs(k,Math.max(1,+cfg.fvg.n||4),I.atr,cfg.fvg.shrink!==false,cfg.fvg.dir);
  if(cfg.rsic.on)I.rsic=rsi(c,Math.max(2,+cfg.rsic.len||14));
  if(cfg.ob.on)I.ob=orderBlocks(k,I.ms.ev,Math.max(1,+cfg.ob.n||3));
  if(cfg.lsob.on)I.lsob=lsobs(k,+cfg.lsob.pv>0?Math.max(2,+cfg.lsob.pv):L,cfg.lsob,openBar(k,tf));
  if(ext){if(cfg.risk.on&&ext.risk)Object.assign(I,{risk:ext.risk,riskTab:ext.riskTab,riskNow:ext.riskNow});if(cfg.heat.on&&ext.heat)Object.assign(I,{heat:ext.heat,heatTh:ext.heatTh,heatAvg:ext.heatAvg,heatNow:ext.heatNow})}
  if(cfg.vp.on&&cfg.vp.range!=="vis"){const n=+cfg.vp.range||200;I.vpFix=vprofile(k,k.length-n,k.length-1,+cfg.vp.rows||60,+cfg.vp.va||70)}
  return I}

// ---------- Format ----------
const nf=(p,d)=>p.toLocaleString("de-DE",{minimumFractionDigits:d,maximumFractionDigits:d});
function fmt(p){if(p==null||!isFinite(p))return"–";const a=Math.abs(p);if(a>=1000)return nf(p,2);if(a>=100)return nf(p,2);if(a>=1)return nf(p,a>=10?3:4);return p.toLocaleString("de-DE",{maximumSignificantDigits:4})}
const pct=v=>(v>=0?"+":"")+nf(v,1)+" %";
function tlab(t,tf,full){const d=new Date(t),p=n=>String(n).padStart(2,"0");if(TFMS[tf]>=6048e5&&tf!=="1M")tf="1w";else if(TFMS[tf]>=864e5&&tf!=="1M")tf="1d";
  if(tf==="1w"||tf==="1M")return`${p(d.getDate())}.${p(d.getMonth()+1)}.${String(d.getFullYear()).slice(2)}`;
  if(tf==="1d")return full?`${p(d.getDate())}.${p(d.getMonth()+1)}.${d.getFullYear()}`:`${p(d.getDate())}.${p(d.getMonth()+1)}.`;
  return full?`${p(d.getDate())}.${p(d.getMonth()+1)}. ${p(d.getHours())}:${p(d.getMinutes())}`:`${p(d.getHours())}:${p(d.getMinutes())}`}

// ---------- Zeichnen ----------
const THEME={dark:{bg:"#0e131b",grid:"rgba(255,255,255,.06)",txt:"#8d99ab",fg:"#e7ecf3",up:"#3ccf8a",dn:"#e7ecf3",axis:"#151c27",gold:"#f0a33a",goldbg:"rgba(240,163,58,.16)",blue:"#5b9bff",red:"#ff6b5e",green:"#3ccf8a",grey:"#6f7b8d",cross:"rgba(231,236,243,.45)"},
  light:{bg:"#ffffff",grid:"rgba(0,0,0,.06)",txt:"#5d6878",fg:"#141a24",up:"#0f8a4f",dn:"#3b4250",axis:"#f3f5f8",gold:"#c77a12",goldbg:"rgba(217,149,28,.16)",blue:"#2f6fd6",red:"#c8372d",green:"#0f8a4f",grey:"#8d99ab",cross:"rgba(20,26,36,.4)"}};
const rkCol=r=>{const v=Math.max(0,Math.min(1,r)),m=(a,b,t)=>Math.round(a+(b-a)*t);return v<.5?`rgb(${m(0,240,v/.5)},200,${m(83,0,v/.5)})`:`rgb(${m(240,230,(v-.5)/.5)},${m(200,30,(v-.5)/.5)},${m(0,30,(v-.5)/.5)})`};
const BUB=[[.5,"#1d2bd6"],[.75,"#2f6bff"],[1,"#18c7e6"],[1.25,"#22c55e"],[1.5,"#e6d200"],[1.75,"#f59e0b"],[2,"#f2591a"],[Infinity,"#e11d2e"]];
const heatIdx=(v,th)=>{if(th){const k=th.findIndex(t=>v<t);return k<0?7:k}return BUB.findIndex(b=>v<b[0])};
// Farben wie im Pine-Indikator „Bayazit Hitze“ (für den Live-Chart umschaltbar)
const BUBTV=["#00008b","#003cff","#00dcff","#00e600","#ffeb00","#ffaa00","#ff5a00","#e60000"];let PALTV=false;
const heatCol=(v,th)=>PALTV?BUBTV[heatIdx(v,th)]:BUB[heatIdx(v,th)][1];
const heatTxt=(v,th)=>["Kalt (unter dem Schnitt)","Kalt (unter dem Schnitt)","Kalt (unter dem Schnitt)","Normal","Warm","Heiß","Sehr heiß","Überhitzt"][heatIdx(v,th)];
const hexRgb=h=>{const m=/^#?([0-9a-f]{6})$/i.exec(h||"");if(!m)return null;const n=parseInt(m[1],16);return[n>>16&255,n>>8&255,n&255]};
const ra=(h,a)=>{const c=hexRgb(h);return c?`rgba(${c[0]},${c[1]},${c[2]},${a})`:h};
const isLight=h=>{const c=hexRgb(h);return c?(0.299*c[0]+0.587*c[1]+0.114*c[2])/255>0.85:false};
// Zeit <-> Kerzen-Index (für Zeichnungen, auch über Zeitrahmen hinweg)
const TFMS={"1m":6e4,"3m":18e4,"5m":3e5,"15m":9e5,"30m":18e5,"1h":36e5,"2h":72e5,"4h":144e5,"12h":432e5,"1d":864e5,"1w":6048e5,"1M":2592e6};
function tIdx(k,t,tf){const n=k.length,ms=TFMS[tf]||864e5;if(!n)return 0;if(t<=k[0].t)return(t-k[0].t)/ms;if(t>=k[n-1].t)return n-1+(t-k[n-1].t)/ms;
  let a=0,b=n-1;while(b-a>1){const m=(a+b)>>1;if(k[m].t<=t)a=m;else b=m}return a+(t-k[a].t)/(k[b].t-k[a].t)}
function idxT(k,i,tf){const n=k.length,ms=TFMS[tf]||864e5;if(!n)return 0;if(i<=0)return k[0].t+i*ms;if(i>=n-1)return k[n-1].t+(i-n+1)*ms;const a=Math.floor(i);return k[a].t+(i-a)*(k[a+1].t-k[a].t)}
function niceStep(range,n){const raw=range/n,p=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/p;return(f<1.5?1:f<3?2:f<7?5:10)*p}

function draw(ctx,W,H,S){const th=S.th||THEME.dark,k=S.k,I=S.I||{},cfg=S.cfg,tf=S.tf;
  const AX=74,TA=22,pw=W-AX;
  ctx.fillStyle=th.bg;ctx.fillRect(0,0,W,H);ctx.textBaseline="middle";
  if(!k||!k.length){ctx.fillStyle=th.txt;ctx.font="14px sans-serif";ctx.textAlign="center";ctx.fillText("Keine Daten",W/2,H/2);return null}
  const subs=[];if(cfg.rsi.on&&I.rsi)subs.push("rsi");if(cfg.macd.on&&I.macd)subs.push("macd");if(cfg.risk.on&&I.risk)subs.push("risk");if(cfg.heat.on&&I.heat)subs.push("heat");if(cfg.mcvd&&cfg.mcvd.on&&I.mcvd)subs.push("mcvd");
  // Reihenfolge und Höhe der unteren Fenster (vom Nutzer verschoben / gezogen)
  const ORD=S.paneOrd||[];subs.sort((a,b)=>{const ia=ORD.indexOf(a),ib=ORD.indexOf(b);return(ia<0?99:ia)-(ib<0?99:ib)});
  // Zugeklappte Fenster verschwinden aus dem Chart und erscheinen als eigene Leiste darunter (wie BOD)
  const minS=subs.filter(s=>(S.minP||{})[s]);for(const s of minS)subs.splice(subs.indexOf(s),1);
  const MIN=S.minP||{},PH=S.paneH||{},nFull=subs.filter(s=>!MIN[s]).length,fullH=nFull?Math.round((H-TA)*[0,0.2,0.17,0.15,0.13][nFull]):0,
    hOf0=s=>MIN[s]?18:PH[s]?Math.max(40,Math.round((H-TA)*PH[s])):fullH,sum0=subs.reduce((a,s)=>a+hOf0(s),0),sc=sum0>(H-TA)*.72?(H-TA)*.72/sum0:1,
    hOf=s=>MIN[s]?18:Math.round(hOf0(s)*sc),mainH=H-TA-subs.reduce((a,s)=>a+hOf(s),0);
  const PNAME={rsi:"RSI",macd:"MACD",risk:"Risiko",heat:"Hitze",mcvd:"Kaufdruck je Börse"};
  const from=S.view.from,to=S.view.to,cw=pw/(to-from),X=i=>(i-from+0.5)*cw;
  const i0=Math.max(0,Math.floor(from)),i1=Math.min(k.length-1,Math.ceil(to));
  let lo=Infinity,hi=-Infinity;for(let i=i0;i<=i1;i++){if(k[i].l<lo)lo=k[i].l;if(k[i].h>hi)hi=k[i].h}
  if(!isFinite(lo)){lo=k[k.length-1].l;hi=k[k.length-1].h}
  const pad=(hi-lo)*0.08||hi*0.01;lo-=pad;hi+=pad;
  if(S.view.man&&S.view.hi>S.view.lo){lo=S.view.lo;hi=S.view.hi}
  // Skala: linear, logarithmisch (gleiche Prozent = gleicher Abstand) oder Prozent (Achse in % ab der ersten sichtbaren Kerze)
  const SC=S.scale||"lin",LOG=SC==="log"&&lo>0;
  const mT=6,mB=mainH-6,lLo=LOG?Math.log(lo):0,lHi=LOG?Math.log(hi):0,
    Y=LOG?p=>mT+(lHi-Math.log(Math.max(p,1e-12)))/(lHi-lLo)*(mB-mT):p=>mT+(hi-p)/(hi-lo)*(mB-mT),
    P=LOG?y=>Math.exp(lHi-(y-mT)/(mB-mT)*(lHi-lLo)):y=>hi-(y-mT)/(mB-mT)*(hi-lo);
  const pBase=k[Math.max(0,Math.min(k.length-1,Math.ceil(from)))].c,AXF=SC==="pct"&&pBase>0?v=>{const r=(v/pBase-1)*100;return(r>=0?"+":"")+r.toFixed(Math.abs(r)<10?2:1).replace(".",",")+" %"}:fmt;
  const tags=[],lbls=[],lbR=[],lightTh=isLight(th.bg),C=h=>lightTh&&isLight(h)?th.fg:h;
  const last0=k.length-1,LN=S.lblN??10,LE=Math.max(0,Math.min(pw-4,(last0-from+0.5+LN)*cw));
  const font=(s,b)=>ctx.font=`${b?"600 ":""}${s}px "JetBrains Mono",ui-monospace,monospace`;
  const line=(x1,y1,x2,y2,col,w=1,dash)=>{ctx.beginPath();ctx.strokeStyle=col;ctx.lineWidth=w;ctx.setLineDash(dash||[]);ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.setLineDash([])};
  const series=(v,col,w=1.4,dash,Yf=Y)=>{ctx.beginPath();ctx.strokeStyle=col;ctx.lineWidth=w;ctx.setLineDash(dash||[]);let on=false;
    for(let i=i0;i<=i1;i++){if(v[i]==null){on=false;continue}const x=X(i),y=Yf(v[i]);if(on)ctx.lineTo(x,y);else{ctx.moveTo(x,y);on=true}}ctx.stroke();ctx.setLineDash([])};
  const hl=(p,fromI,col,w,dash,name)=>{if(p==null||!isFinite(p))return;const y=Y(p);const x1=fromI==null?0:Math.max(0,Math.min(X(fromI),LE-12));
    if(y>=mT-2&&y<=mB+2){line(x1,y,LE,y,col,w,dash);if(name)lbls.push({y,col,n:name,p})}};
  const band=(a,b,fromI,col)=>{if(a==null||b==null)return;const y1=Y(Math.max(a,b)),y2=Y(Math.min(a,b)),x1=fromI==null?0:Math.max(0,Math.min(X(fromI),LE-12));ctx.fillStyle=col;ctx.fillRect(x1,y1,LE-x1,Math.max(1,y2-y1))};
  const dot=(i,p,col,txt,above)=>{const x=X(i),y=Y(p);if(x<-10||x>pw+10)return;ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,3.5,0,7);ctx.fill();if(txt){font(11,1);ctx.textAlign="center";ctx.fillText(txt,x,y+(above?-12:12))}};

  // Raster
  ctx.save();ctx.beginPath();ctx.rect(0,0,pw,mainH);ctx.clip();
  const st=niceStep(hi-lo,6);font(10);ctx.textAlign="left";
  for(let v=Math.ceil(lo/st)*st;v<=hi;v+=st)line(0,Y(v),pw,Y(v),th.grid,1);
  const step=Math.max(1,Math.ceil(95/cw));for(let i=Math.ceil(from/step)*step;i<=to;i+=step)line(X(i),0,X(i),H-TA,th.grid,1);

  // Zonen (hinten)
  const last=k.length-1,price=k[last].c;
  const bm=(cfg.boxes&&cfg.boxes.mode)||"short",bn=Math.max(3,+(cfg.boxes&&cfg.boxes.n)||20);
  const endX=i=>bm==="edge"?pw:Math.min(pw,X(bm==="fix"?Math.min(i+bn,last+6):last+6));
  const box=(o,fill,stroke,lab)=>{const x1=Math.max(0,X(o.i)),x2=endX(o.i);if(x2<=x1)return;const y1=Y(o.top),y2=Y(o.bot);ctx.fillStyle=fill;ctx.fillRect(x1,y1,x2-x1,Math.max(1,y2-y1));
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.setLineDash([]);ctx.strokeRect(x1+0.5,y1+0.5,x2-x1-1,Math.max(1,y2-y1))}
    font(9,1);ctx.textAlign="left";ctx.fillStyle=stroke||th.txt;if(x2-x1>30)ctx.fillText(lab,x1+3,(y1+y2)/2)};
  if(cfg.sr.on&&I.sr){const above=I.sr.filter(z=>z.lo>price).sort((a,b)=>a.lo-b.lo).slice(0,2),below=I.sr.filter(z=>z.hi<price).sort((a,b)=>b.hi-a.hi).slice(0,2),inside=I.sr.filter(z=>z.lo<=price&&z.hi>=price);
    [...above,...below,...inside].forEach(z=>box({i:z.i,top:z.hi,bot:z.lo},ra(cfg.sr.col,(+cfg.sr.op||14)/100),null,`S/R ×${z.n}`))}
  const bc=(o,c,t)=>C(t===1?c.cBull:c.cBear),op=c=>(+c.op||15)/100;
  if(cfg.ob.on&&I.ob)I.ob.forEach(o=>box(o,ra(bc(o,cfg.ob,o.t),op(cfg.ob)),ra(bc(o,cfg.ob,o.t),.8),o.t===1?"OB ▲":"OB ▼"));
  if(cfg.lsob.on&&I.lsob)I.lsob.forEach(o=>{const col=bc(o,cfg.lsob,o.t),x1=Math.max(0,X(o.i)-cw/2),x2=o.end!=null?Math.min(pw,X(o.end)+cw/2):endX(o.i);if(x2<=x1)return;
    const y1=Y(o.top),y2=Y(o.bot),dead=o.end!=null;ctx.fillStyle=ra(col,op(cfg.lsob)*(dead?.5:1));ctx.fillRect(x1,y1,x2-x1,Math.max(1,y2-y1));
    ctx.strokeStyle=ra(col,dead?.45:.9);ctx.lineWidth=1;ctx.setLineDash(dead?[4,3]:[]);ctx.strokeRect(x1+0.5,y1+0.5,x2-x1-1,Math.max(1,y2-y1));ctx.setLineDash([]);
    font(9,1);const lab="LSOB"+(dead?" ✕ "+o.why:""),w=ctx.measureText(lab).width+8,ly=o.t===1?y2+2:y1-15;ctx.fillStyle=ra(col,.85);ctx.fillRect(x1,ly,w,13);ctx.fillStyle="#fff";ctx.textAlign="left";ctx.textBaseline="middle";ctx.fillText(lab,x1+4,ly+7);
    if(cfg.lsob.sig!==false&&o.sig!=null&&o.sig>=i0&&o.sig<=i1){const x=X(o.sig),q=k[o.sig],y=o.t===1?Y(q.l)+12:Y(q.h)-12;ctx.fillStyle=o.t===1?"#26a69a":"#ef5350";ctx.beginPath();if(o.t===1){ctx.moveTo(x,y-6);ctx.lineTo(x-6,y+5);ctx.lineTo(x+6,y+5)}else{ctx.moveTo(x,y+6);ctx.lineTo(x-6,y-5);ctx.lineTo(x+6,y-5)}ctx.closePath();ctx.fill()}});
  if(cfg.fvg.on&&I.fvg)I.fvg.forEach(f=>{const fc=bc(f,cfg.fvg,f.t);box(f,ra(fc,op(cfg.fvg)),null,`FVG ${f.t===1?"▲":"▼"}${f.fill>0?" "+f.fill+" %":""}`);
    const x1=Math.max(0,X(f.i)),x2=endX(f.i);if(x2>x1){const ym=Y((f.top+f.bot)/2);line(x1,ym,x2,ym,ra(fc,.6),1,[2,3])}});

  // Volumenprofil
  let vp=null;if(cfg.vp.on){vp=cfg.vp.range==="vis"?vprofile(k,i0,Math.min(i1,last),+cfg.vp.rows||60,+cfg.vp.va||70):I.vpFix}
  if(vp){if(cfg.vp.hist!==false){const wMax=pw*0.22;vp.b.forEach((v,r)=>{const yA=Y(vp.lo+(r+1)*vp.step),yB=Y(vp.lo+r*vp.step),w=v/vp.max*wMax;
        ctx.fillStyle=r===vp.poc?ra(cfg.vp.cPOC,.55):r>=vp.a&&r<=vp.z?ra(cfg.vp.cVA,.28):"rgba(141,153,171,.16)";ctx.fillRect(pw-w,yA+0.5,w,Math.max(1,yB-yA-1))})}
    const vf=Math.max(i0,vp.from??i0);hl(vp.vah,vf,C(cfg.vp.cVA),1,[4,3],"VAH");hl(vp.val,vf,C(cfg.vp.cVA),1,[4,3],"VAL");hl(vp.pocP,vf,C(cfg.vp.cPOC),1.4,null,"POC");
    // Bei "letzte X Kerzen": Beginn des Bereichs mit einer feinen senkrechten Linie markieren, damit man sieht, welche Kerzen zählen
    if(cfg.vp.range!=="vis"&&vp.from!=null&&vp.from>=i0&&vp.from<=i1){const xs=X(vp.from)-cw/2;line(xs,mT,xs,mB,ra(cfg.vp.cVA,.45),1,[2,4]);font(10);ctx.fillStyle=ra(cfg.vp.cVA,.8);ctx.textAlign="left";ctx.textBaseline="top";ctx.fillText("VP "+(vp.to-vp.from+1)+" Kerzen",xs+4,mT+4)}}

  // Volumen
  if(cfg.vol.on){let vm=0;for(let i=i0;i<=i1;i++)vm=Math.max(vm,k[i].v||0);if(vm>0){const vh=mainH*0.16;
      for(let i=i0;i<=i1;i++){const x=k[i],h=(x.v||0)/vm*vh;ctx.fillStyle=x.c>=x.o?"rgba(60,207,138,.28)":"rgba(141,153,171,.25)";ctx.fillRect(X(i)-cw*0.35,mB-h,Math.max(1,cw*0.7),h)}}}

  // Linien-Indikatoren
  if(cfg.bb.on&&I.bb){const bcl=C(cfg.bb.col);series(I.bb.up,ra(bcl,.7),1);series(I.bb.dn,ra(bcl,.7),1);series(I.bb.mid,ra(bcl,.45),1,[4,3])}
  (I.ma||[]).forEach(m=>{if(m){const mc=C(m.col);series(m.v,mc,1.5);const v=m.v[last];if(v!=null)tags.push({y:Y(v),col:mc,t:fmt(v),off:Y(v)<mT||Y(v)>mB})}});
  if(cfg.vwap.on&&I.vwap){const vc=C(cfg.vwap.col);series(I.vwap,vc,1.5);tags.push({y:Y(I.vwap[last]),col:vc,t:fmt(I.vwap[last])})}

  // Golden Zone
  const gz=I.gz;
  if(cfg.gz.on&&gz&&gz.lv){const v=gz.lv,fr=cfg.gz.ab==="1"?gz.from:gz.Hi,dc=gz.dir===1?C(cfg.sk.cLong):C(cfg.sk.cShort),gc=C(cfg.gz.cZone),tc=C(cfg.gz.cTP),lc=C(cfg.gz.cLine);
    // Anzeige: Vorauswahl oder eigene Häkchen je Linie
    const g=cfg.gz,m=g.show||"eigen",on=k=>m==="alle"?true:m==="zone"?k==="sZ":m==="zonetp"?(k==="sZ"||k==="sT1"||k==="sT2"):g[k]!==false;
    if(on("sZ")){band(v.g1,v.g2,fr,ra(gc,.16));hl(v.g1,fr,gc,1.3,null,"GZ 0,618");hl(v.g2,fr,gc,1.3,null,"GZ 0,786")}
    if(on("s0"))hl(v.h,fr,lc,1,null,"GZ 0");if(on("s5"))hl(v.f5,fr,lc,1,[4,3],"GZ 0,5");
    if(on("s1"))hl(v.l,fr,dc,1.5,null,"GZ 1,0");if(on("sT1"))hl(v.tp1,fr,tc,1.3,null,"TP1");if(on("sT2"))hl(v.tp2,fr,tc,1.1,[5,4],"TP2");
    // gestrichelte Linie vom 1-Punkt zum 0-Punkt: zeigt, über welche Bewegung die Golden Zone gezogen ist
    if(g.sLine!==false&&gz.Hi!=null&&gz.Li!=null){const xa=X(gz.Li),ya=Y(v.l),xb=X(gz.Hi),yb=Y(v.h);line(xa,ya,xb,yb,ra(gc,.85),1,[5,4]);ctx.save();ctx.font='700 10px "JetBrains Mono",monospace';ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=gc;ctx.fillText("1",xa,ya+(ya>yb?11:-11));ctx.fillText("0",xb,yb+(yb>ya?11:-11));ctx.restore()}}
  // Fibonacci (Trend, wie BFT)
  if(cfg.fib.on&&gz&&gz.lv){const h=gz.lv.h,l=gz.lv.l,px=x=>h+x*(l-h),anchor=gz.dir===1?gz.Hi:gz.Hi;
    const lv=String(cfg.fib.levels).split(/[,; ]+/).map(Number).filter(x=>isFinite(x));
    // Golden Zone wählbar: a = 61,8–66,7 % (Standard), b = 66,7–78,6 %
    const f=cfg.fib,zA=f.zr==="b"?0.667:0.618,zB=f.zr==="b"?0.786:0.667;if(f.zone)band(px(zA),px(zB),anchor,ra(C(f.cZone),.14));
    lv.forEach(x=>{const col=C(x>1?(Math.abs(x-1.272)<0.01?f.cExt1:f.cExt2):(x>=zA-0.005&&x<=zB+0.005?f.cGold:f.cLevel)),dash=x>1.5?[5,4]:null;
      hl(px(x),anchor,col,1,dash,`${nf(x*100,1).replace(",0","")} %`)});hl(h,anchor,th.grey,1,null,"0 %");
    // gestrichelte Linie vom 1-Punkt zum 0-Punkt: zeigt, über welche Bewegung die Fibonacci gezogen ist
    if(gz.Hi!=null&&gz.Li!=null){const xa=X(gz.Li),ya=Y(l),xb=X(gz.Hi),yb=Y(h);line(xa,ya,xb,yb,th.grey,1,[5,4]);ctx.save();ctx.font='700 10px "JetBrains Mono",monospace';ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=th.grey;ctx.fillText("1",xa,ya+(ya>yb?11:-11));ctx.fillText("0",xb,yb+(yb>ya?11:-11));ctx.restore()}}
  // Dynamische Fibonacci (BSI)
  const df=I.dfib;
  if(cfg.dfib.on&&df){const f=cfg.dfib,lastL=df.isLong[last],dirC=C(lastL?f.cLong:f.cShort),fm=x=>String(+x.toFixed(3)).replace(".",",");
    if(f.zone&&df.zv){const a=df.zv[0],b=df.zv[1],zs=Math.max(i0,df.start);ctx.beginPath();let st=false;for(let i=zs;i<=i1;i++){if(a[i]==null)continue;const x=X(i),y=Y(a[i]);st?ctx.lineTo(x,y):(ctx.moveTo(x,y),st=true)}
      for(let i=i1;i>=zs;i--){if(b[i]!=null)ctx.lineTo(X(i),Y(b[i]))}if(st){ctx.closePath();ctx.fillStyle=ra(C(f.cZone),(+f.zop||10)/100);ctx.fill()}
      series(a,C(f.cZone),1);series(b,C(f.cZone),1)}
    df.lv.forEach((r,q)=>{const key=String(+r.toFixed(4)),is1=Math.abs(r-1)<1e-6,col=is1&&f.dirCol?dirC:C(DFCOL[key]||f.cOther),tp=r>1,arr=df.v[q];
      if(tp&&f.tp==="dots"){ctx.fillStyle=col;for(let i=Math.max(i0,df.start);i<=i1;i+=Math.max(1,Math.round(4/cw))){if(arr[i]==null)continue;ctx.beginPath();ctx.arc(X(i),Y(arr[i]),1.6,0,7);ctx.fill()}}
      else series(arr,col,is1?2:1.1);
      if(f.lab&&arr[last]!=null){const y=Y(arr[last]);if(y>=mT-2&&y<=mB+2)lbls.push({y,col,n:(tp?"TP ":"")+fm(r),p:arr[last]})}})}
  // SK-System
  const sk=I.sk;
  if(cfg.sk.on&&cfg.sk.st==="alt"&&sk&&sk.dir){const P2=sk.P,ix=sk.idx,c=cfg.sk,dc=C(sk.dir===1?c.cLong:c.cShort),ec=C(c.cEntry),slc=C(c.cSL),tgc=C(c.cTarget);
    hl(P2.z,ix.z,dc,1.4,null,"SK 0");hl(P2.a,ix.a,th.grey,1.2,null,"A");hl(P2.b,ix.b,slc,1.2,[2,3],"B");
    if(sk.phase===1){[0.5,0.618,0.786].forEach(x=>hl(sk.lv[x],ix.b,th.grey,1,[3,3],`0→A ${nf(x*100,1)} %`))}
    else{const fr=sk.goal?ix.z:ix.b;hl(P2.c,ix.c,dc,1.2,null,"C");band(sk.lv[0.5],sk.lv[0.786],fr,ra(C(c.cZone),.16));
      [[0.5,"E1"],[0.559,"E2"],[0.618,"E3"],[0.667,"E4"]].forEach(([x,n])=>hl(sk.lv[x],fr,ec,1,null,n));
      hl(sk.lv[0.786],fr,slc,1.3,[5,3],"SL 78,6");hl(sk.lv[0.886],fr,th.grey,1,[2,3],"88,6");
      if(!sk.goal){hl(sk.t161,ix.brk,tgc,1.3,null,"Ziel 161,8");hl(sk.t200,ix.brk,tgc,1,[5,4],"Ziel 200")}}
    dot(ix.z,P2.z,dc,"0",sk.dir===-1);dot(ix.a,P2.a,th.grey,"A",sk.dir===1);dot(ix.b,P2.b,slc,"B",sk.dir===-1);if(ix.c!=null)dot(ix.c,P2.c,dc,"C",sk.dir===1)}
  // Trendlinien
  if(cfg.tl.on&&I.tl)I.tl.forEach(t=>{const col=C(t.sup?cfg.tl.cSup:cfg.tl.cRes),ext=last+8,y2=t.a.p+t.sl*(ext-t.a.i);
    line(X(t.a.i),Y(t.a.p),X(ext),Y(y2),col,2);const vNow=t.a.p+t.sl*(last-t.a.i);tags.push({y:Y(vNow),col,t:fmt(vNow),off:Y(vNow)<mT||Y(vNow)>mB})});
  // Marktstruktur
  if(cfg.ms.on&&I.ms){if(cfg.ms.labels!==false){font(10,1);ctx.textAlign="center";const hs=I.ms.lab.filter(l=>l.up).slice(-10),ls=I.ms.lab.filter(l=>!l.up).slice(-10);
      [...hs,...ls].forEach(l=>{const x=X(l.i);if(x<0||x>pw)return;ctx.fillStyle=l.t==="HH"||l.t==="HL"?C(cfg.ms.cUp):l.t==="LH"||l.t==="LL"?C(cfg.ms.cDn):th.txt;ctx.fillText(l.t,x,Y(l.p)+(l.up?-11:11))})}
    I.ms.ev.slice(-(+cfg.ms.n||3)).forEach(e=>{const col=C(e.d===1?cfg.ms.cUp:cfg.ms.cDn),y=Y(e.piv.p);line(X(e.piv.i),y,X(e.bar),y,col,1,[4,3]);
      font(9,1);ctx.textAlign="center";ctx.fillStyle=col;ctx.fillText(e.ch?"CHoCH":"BOS",(X(e.piv.i)+X(e.bar))/2,y+(e.d===1?-8:8))})}

  // Kerzen
  const rc=cfg.rsic&&cfg.rsic.on?I.rsic:null,rHi=+(cfg.rsic&&cfg.rsic.hi)||80,rLo=+(cfg.rsic&&cfg.rsic.lo)||20;
  // Kerzenart: Kerzen, hohle Kerzen, Balken (OHLC), Linie, Fläche, Heikin Ashi
  const CT=S.ctype||"candle",kd=CT==="ha"?haOf(k):k;
  if(CT==="line"||CT==="area"){const cl=k.map(x=>x.c),col=th.gold||"#f0a33a";if(CT==="area"){ctx.beginPath();let st=false,fx=0,lx=0;for(let i=i0;i<=i1;i++){const x=X(i),y=Y(cl[i]);if(!st){ctx.moveTo(x,y);fx=x;st=true}else ctx.lineTo(x,y);lx=x}
      ctx.lineTo(lx,mB);ctx.lineTo(fx,mB);ctx.closePath();const g=ctx.createLinearGradient(0,mT,0,mB);g.addColorStop(0,ra(col,.32));g.addColorStop(1,ra(col,.02));ctx.fillStyle=g;ctx.fill()}series(cl,col,2)}
  else for(let i=i0;i<=i1;i++){const x=kd[i],cx=X(i),up=x.c>=x.o,col=up?th.up:th.dn,bw=Math.max(1,cw*0.66);
    if(CT==="bar"){const tk=Math.max(2,bw/2);line(cx,Y(x.h),cx,Y(x.l),col,Math.max(1,Math.min(2,cw*.15)));line(cx-tk,Y(x.o),cx,Y(x.o),col,1);line(cx,Y(x.c),cx+tk,Y(x.c),col,1);continue}
    line(cx,Y(x.h),cx,Y(x.l),col,1);const yo=Y(Math.max(x.o,x.c)),yc=Y(Math.min(x.o,x.c)),hgt=Math.max(1,yc-yo);
    const rv=rc?rc[i]:null,fill=rv!=null&&rv>=rHi?cfg.rsic.cHi:rv!=null&&rv<=rLo?cfg.rsic.cLo:null;
    if(CT==="hollow"&&up&&!fill){ctx.fillStyle=th.bg;ctx.fillRect(cx-bw/2,yo,bw,hgt);ctx.strokeStyle=col;ctx.lineWidth=1;ctx.setLineDash([]);ctx.strokeRect(cx-bw/2+0.5,yo+0.5,Math.max(1,bw-1),Math.max(1,hgt-1));continue}
    ctx.fillStyle=fill||col;ctx.fillRect(cx-bw/2,yo,bw,hgt);if(fill&&bw>3){ctx.strokeStyle=col;ctx.lineWidth=1;ctx.setLineDash([]);ctx.strokeRect(cx-bw/2+0.5,yo+0.5,bw-1,Math.max(1,hgt-1))}}
  // Vergleich: weitere Symbole als Linie, auf die erste sichtbare Kerze normiert (gleicher Startpunkt, dann prozentual)
  if(Array.isArray(S.cmp))S.cmp.forEach(cm=>{const v=cm.v;if(!v)return;let b=-1;for(let i=Math.max(0,Math.ceil(from));i<=i1;i++)if(v[i]>0&&k[i]){b=i;break}if(b<0)return;const f=k[b].c/v[b],w=v.map(x=>x>0?x*f:null);series(w,cm.col,1.6);
    let j=i1;while(j>b&&w[j]==null)j--;const y=Y(w[j]);if(y>mT&&y<mB){const r=(v[j]/v[b]-1)*100;font(10,1);ctx.textAlign="left";const t=cm.n+" "+(r>=0?"+":"")+r.toFixed(2).replace(".",",")+" %",tw=ctx.measureText(t).width;ctx.fillStyle=cm.col;ctx.fillRect(Math.min(pw-tw-8,X(j)+6),y-7,tw+6,14);ctx.fillStyle="#fff";ctx.fillText(t,Math.min(pw-tw-5,X(j)+9),y)}})
  // Liquidität
  if(cfg.liq.on&&I.liq)I.liq.forEach(s=>{const x=k[s.i],cx=X(s.i),col=C(s.t===1?cfg.liq.cBull:cfg.liq.cBear);
    if(s.t===1)line(cx,Y(Math.min(x.o,x.c)),cx,Y(x.l),col,3);else line(cx,Y(Math.max(x.o,x.c)),cx,Y(x.h),col,3);
    line(X(s.from),Y(s.lvl),cx,Y(s.lvl),col,1,[3,3])});
  // Divergenz im Kurs
  if(cfg.rsi.on&&cfg.rsi.div&&I.div)I.div.forEach(d=>{const col=C(d.t===1?cfg.rsi.cDivUp:cfg.rsi.cDivDn);line(X(d.a),Y(d.pa),X(d.b),Y(d.pb),col,1.5,[2,3]);
    font(9,1);ctx.textAlign="center";ctx.fillStyle=col;ctx.fillText(d.t===1?"Div▲":"Div▼",X(d.b),Y(d.pb)+(d.t===1?14:-14))});

  // Beschriftung am Linienende: Name (Preis); fast gleiche Preise zusammenfassen
  lbls.sort((a,b)=>a.y-b.y);const mg=[];lbls.forEach(l=>{const m=mg[mg.length-1];if(m&&Math.abs(m.p-l.p)<=Math.abs(l.p)*0.0008){if(!m.n.split(" · ").includes(l.n))m.n+=" · "+l.n}else mg.push({...l})});
  font(10,1);ctx.textAlign="left";let prevL=-99;
  const edgeVis=(last0-from+0.5)*cw<=pw+40;
  mg.forEach(l=>{if(!edgeVis||l.y<mT-4||l.y>mB+4)return;const t=`${l.n} (${fmt(l.p)})`,w=ctx.measureText(t).width;// passt der Name nicht mehr ganz neben die letzte Kerze, verschwindet er sofort (wie rLblX in index.html)
    const mn=(last0-from+0.5)*cw+cw*1.2+5;if(mn+w>pw-3+(pw<450?w*.35:0))return;const y=Math.max(l.y,prevL+12);prevL=y;
    let x=LE+5;if(x+w>pw-3){x=pw<450?pw-3-w:Math.max(pw-3-w,mn);ctx.fillStyle=lightTh?"rgba(255,255,255,.82)":"rgba(14,19,27,.78)";ctx.fillRect(x-3,y-6,w+6,12)}
    ctx.fillStyle=l.col;ctx.fillText(t,x,y);lbR.push({x:x-3,y:y-7,w:w+6,h:14})});
  ctx.restore();

  // Unterfenster
  const panes=[],axQ=[],subTags=[];let top=mainH;
  // Skalen-Zahlen und Wert-Schilder merken sich ihr Fenster: liegen sie (bei gestreckter/verschobener Skala) außerhalb, werden sie nicht gezeichnet
  let cT=0,cB=0;const axP=(...q)=>q.forEach(x=>{x.a=cT;x.b=cB;axQ.push(x)}),tgP=x=>{x.a=cT;x.b=cB;subTags.push(x)};
  S._pBtn=[];subs.forEach(s=>{const subH=hOf(s);cT=top;cB=top+subH;const pz=(S.paneZ||{})[s]||1,pm=top+subH/2+((S.paneO||{})[s]||0)*subH,pT=pm-(subH/2-6)*pz,pB=pm+(subH/2-6)*pz;panes.push({s,top,h:subH,mini:!!MIN[s]});line(0,top,W,top,th.grid,1);
    ctx.save();ctx.beginPath();ctx.rect(0,top,pw,subH);ctx.clip();
    // ▲▼ zum Verschieben (nur wenn es mehr als ein unteres Fenster gibt)
    if(subs.length>1){const bx=pw+14;(S._pBtn=S._pBtn||[]).push({s,d:-1,x:bx-10,y:top+1,w:20,h:20},{s,d:1,x:bx+12,y:top+1,w:20,h:20})}
    if(MIN[s]){font(10,1);ctx.textAlign="left";ctx.fillStyle=th.txt;ctx.fillText(`▸ ${PNAME[s]}  (zugeklappt – Doppeltipp öffnet)`,52,top+subH/2);ctx.restore();top+=subH;return}
    if(s==="rsi"){const Yr=v=>pT+(100-v)/100*(pB-pT);panes[panes.length-1].V=[pT,pB,100,0,v=>nf(v,1)];const hiL=+cfg.rsi.hi||70,loL=+cfg.rsi.lo||30;
      ctx.fillStyle="rgba(179,136,255,.06)";ctx.fillRect(0,Yr(hiL),pw,Yr(loL)-Yr(hiL));
      line(0,Yr(hiL),pw,Yr(hiL),th.grey,1,[4,3]);line(0,Yr(loL),pw,Yr(loL),th.grey,1,[4,3]);line(0,Yr(50),pw,Yr(50),th.grid,1,[2,3]);
      const rcl=C(cfg.rsi.col);series(I.rsi,rcl,1.4,null,Yr);
      if(cfg.rsi.div&&I.div)I.div.forEach(d=>line(X(d.a),Yr(d.ra),X(d.b),Yr(d.rb),C(d.t===1?cfg.rsi.cDivUp:cfg.rsi.cDivDn),1.5,[2,3]));
      const rv=I.rsi[last];font(10,1);ctx.textAlign="left";ctx.fillStyle=rcl;ctx.fillText(`RSI ${cfg.rsi.len}  ${rv!=null?nf(rv,1):"–"}`,6,top+12);
      axP({y:Yr(hiL),t:String(hiL)},{y:Yr(50),t:"50"},{y:Yr(loL),t:String(loL)});if(rv!=null)tgP({y:Yr(rv),col:rcl,t:nf(rv,1)})}
    else if(s==="macd"){const m=I.macd;let mx=0;for(let i=i0;i<=i1;i++)[m.m[i],m.sig[i],m.h[i]].forEach(v=>{if(v!=null)mx=Math.max(mx,Math.abs(v))});mx=mx||1;
      const Ym=v=>pT+(mx-v)/(2*mx)*(pB-pT);panes[panes.length-1].V=[pT,pB,mx,-mx,fmt];line(0,Ym(0),pw,Ym(0),th.grid,1);
      for(let i=i0;i<=i1;i++){const v=m.h[i];if(v==null)continue;ctx.fillStyle=v>=0?"rgba(60,207,138,.5)":"rgba(255,107,94,.5)";const y=Ym(v),y0=Ym(0);ctx.fillRect(X(i)-cw*0.35,Math.min(y,y0),Math.max(1,cw*0.7),Math.abs(y-y0))}
      const mc=C(cfg.macd.cM),sc=C(cfg.macd.cS);series(m.m,mc,1.3,null,Ym);series(m.sig,sc,1.3,null,Ym);
      font(10,1);ctx.textAlign="left";ctx.fillStyle=th.txt;ctx.fillText(`MACD ${cfg.macd.f}/${cfg.macd.s}/${cfg.macd.sig}`,6,top+12);
      axP({y:Ym(0),t:"0"});const mv=m.m[last],sv=m.sig[last];if(mv!=null)tgP({y:Ym(mv),col:mc,t:fmt(mv)});if(sv!=null)tgP({y:Ym(sv),col:sc,t:fmt(sv)})}
    else if(s==="risk"){const Yk=v=>pT+(1-v)*(pB-pT),r=I.risk;panes[panes.length-1].V=[pT,pB,1,0,v=>nf(v,3)];
      [[1,th.red,[4,3]],[0.8,"rgba(255,107,94,.45)",[2,3]],[0.5,th.grey,[4,3]],[0.2,"rgba(60,207,138,.45)",[2,3]],[0,th.green,[4,3]]].forEach(([v,c,d])=>line(0,Yk(v),pw,Yk(v),c,1,d));
      ctx.lineWidth=1.8;ctx.setLineDash([]);let pv=null;
      for(let i=i0;i<=i1;i++){const v=r[i];if(v==null){pv=null;continue}if(pv!=null){ctx.beginPath();ctx.strokeStyle=rkCol(v);ctx.moveTo(X(i-1),Yk(pv));ctx.lineTo(X(i),Yk(v));ctx.stroke()}pv=v}
      const rn=I.riskNow!=null?I.riskNow:r[last];
      let tx=6;if(false){const rows=I.riskTab,rh=Math.max(9,Math.min(13,(pB-pT-2)/(rows.length+1))),cw2=[56,78,48],tw=cw2.reduce((a,b)=>a+b,0);
        ctx.fillStyle=isLight(th.bg)?"rgba(255,255,255,.92)":"rgba(14,19,27,.88)";ctx.fillRect(4,pT,tw+4,rh*(rows.length+1)+2);font(Math.min(10,rh-2),1);
        const head=["Risiko","Preis","Zeit %"];let x=6;ctx.fillStyle=th.txt;ctx.textAlign="left";head.forEach((h,q)=>{ctx.fillText(h,x,pT+rh/2+1);x+=cw2[q]});
        rows.forEach((w,q)=>{const y=pT+rh*(q+1)+rh/2+1;if(w.cur){ctx.fillStyle="rgba(240,163,58,.35)";ctx.fillRect(4,y-rh/2,tw+4,rh)}
          let x=6;ctx.fillStyle=w.cur?th.fg:rkCol(w.r);ctx.fillText((w.cur?"▶ ":"")+nf(w.r,w.cur?3:1),x,y);x+=cw2[0];ctx.fillStyle=th.fg;ctx.fillText(fmt(w.p),x,y);x+=cw2[1];ctx.fillStyle=w.cur?th.gold:th.txt;ctx.fillText(w.cur?"aktuell":nf(w.z,1),x,y)});tx=tw+16}
      font(10,1);ctx.textAlign="left";ctx.fillStyle=th.fg;ctx.fillText(`Risiko ${rn!=null?nf(rn,3):"–"}`,tx,top+12);
      axP({y:Yk(1),t:"1,0"},{y:Yk(0.5),t:"0,5"},{y:Yk(0),t:"0,0"});if(rn!=null)tgP({y:Yk(rn),col:rkCol(rn),t:nf(rn,3)})}
    else if(s==="heat"){const h=I.heat;let lo2=0.8,hi2=1.25;for(let i=i0;i<=i1;i++){const v=h[i];if(v!=null){if(v<lo2)lo2=v;if(v>hi2)hi2=v}}lo2=Math.min(lo2,0.95);const sp=hi2-lo2;lo2-=sp*0.04;hi2+=sp*0.06;
      const Yh=v=>pT+(hi2-v)/(hi2-lo2)*(pB-pT),y1=Yh(1);panes[panes.length-1].V=[pT,pB,hi2,lo2,v=>nf(v,2)];
      const lv=I.heatTh?[I.heatTh[4],I.heatTh[6]]:[1.5,2];lv.forEach(v=>{if(v<hi2)line(0,Yh(v),pw,Yh(v),"rgba(255,107,94,.5)",1,[4,3])});if(!I.heatTh&&lo2<0.75)line(0,Yh(0.75),pw,Yh(0.75),"rgba(0,188,212,.5)",1,[2,3]);
      for(let i=i0;i<=i1;i++){const v=h[i];if(v==null)continue;const y=Yh(v);ctx.fillStyle=heatCol(v,I.heatTh);ctx.fillRect(X(i)-cw*0.38,Math.min(y,y1),Math.max(1,cw*0.76),Math.max(1,Math.abs(y-y1)))}
      line(0,y1,pw,y1,th.fg,1);const hn=I.heatNow!=null?I.heatNow:h[last];
      font(10,1);ctx.textAlign="left";ctx.fillStyle=th.fg;
      ctx.fillText(`Hitze ${hn!=null?nf(hn,2):"–"}${I.heatAvg?` · ${Math.round(+cfg.heat.len||20)}-Wochen-Schnitt ${fmt(I.heatAvg)}`:""}${hn!=null?" · "+heatTxt(hn,I.heatTh):""}`,6,top+12);
      axP({y:y1,t:"1,00"});lv.forEach(v=>{if(v<hi2)axP({y:Yh(v),t:nf(v,2)})});if(hn!=null)tgP({y:Yh(hn),col:heatCol(hn,I.heatTh),t:nf(hn,2)})}
    else if(s==="mcvd"){const M=I.mcvd,md=M.mode,fu=v=>{const a=Math.abs(v),t=a>=1e9?nf(a/1e9,2)+" Mrd":a>=1e6?nf(a/1e6,2)+" Mio":a>=1e3?nf(a/1e3,1)+" Tsd":nf(a,0);return(v>=0?"+":"−")+t+" $"};
      // aufaddieren: ab dem letzten Zurücksetzen (Tag/Sitzung) bzw. ab der ersten sichtbaren Kerze
      const cum=M.src.map(q=>{const v=new Array(k.length).fill(null);let c=0,on=false;const st=md==="sicht"?Math.max(0,i0):0;for(let i=st;i<=i1;i++){if(md!=="sicht"&&M.rs[i])c=0;const x=q.d[i];if(x!=null){c+=x;on=true}v[i]=on?c:null}return v});
      let lo=0,hi=0;cum.forEach(v=>{for(let i=i0;i<=i1;i++){const x=v[i];if(x!=null){if(x<lo)lo=x;if(x>hi)hi=x}}});const sp=(hi-lo)||1;lo-=sp*.08;hi+=sp*.08;
      const Yc=v=>pT+(hi-v)/(hi-lo)*(pB-pT);panes[panes.length-1].V=[pT,pB,hi,lo,fu];line(0,Yc(0),pw,Yc(0),th.grey,1,[2,3]);
      if(md!=="sicht")for(let i=Math.max(1,i0);i<=i1;i++)if(M.rs[i])line(X(i)-cw/2,top+16,X(i)-cw/2,top+subH,th.grid,1,[1,3]);
      const lab=[];M.src.forEach((q,j)=>{const col=C(q.col);series(cum[j],col,q.perp?1.2:1.6,q.perp?[5,3]:null,Yc);let e=i1;while(e>=i0&&cum[j][e]==null)e--;if(e>=i0)lab.push({y:Yc(cum[j][e]),col,t:q.n+"  "+fu(cum[j][e]),v:cum[j][e]})});
      // Schilder rechts, ohne Überlappung untereinander
      font(10,1);lab.sort((a,b)=>a.y-b.y);{const gap=Math.min(15,Math.max(11,(subH-24)/Math.max(1,lab.length))),lo2=top+18+gap/2,hi2=top+subH-gap/2-2;let py=-1e9;lab.forEach(o=>{o.y=Math.max(o.y,py+gap,lo2);py=o.y});const over=lab.length?lab[lab.length-1].y-hi2:0;if(over>0){lab.forEach(o=>o.y-=over);for(let q=lab.length-2;q>=0;q--)lab[q].y=Math.min(lab[q].y,lab[q+1].y-gap)}}lab.forEach(o=>{const y=o.y,tw=ctx.measureText(o.t).width+10;const x=Math.max(4,pw-tw-4);ctx.fillStyle=o.col;ctx.globalAlpha=.9;ctx.fillRect(x,y-7,tw,14);ctx.globalAlpha=1;ctx.fillStyle=isLight(o.col)?"#111":"#fff";ctx.textAlign="left";ctx.fillText(o.t,x+5,y+.5)});
      ctx.textAlign="left";ctx.fillStyle=th.fg;const rl={tag:"täglich 0 Uhr UTC",sitzung:"je Sitzung",sicht:"ab sichtbarem Bereich"}[md]||"";
      let head=`Kaufdruck je Börse · ${rl}`;if(M.note)head+=" · "+M.note;ctx.fillText(head,6,top+12);
      // Ampel: Spot und Perps gegenläufig?
      if(cfg.mcvd.sig&&M.sig){const tw0=ctx.measureText(head).width,g=M.sig;ctx.font='700 10px "JetBrains Mono",monospace';const tw=ctx.measureText(g.t).width+12;ctx.fillStyle=g.col;ctx.fillRect(tw0+14,top+5,tw,14);ctx.fillStyle="#fff";ctx.fillText(g.t,tw0+20,top+12.5)}
      axP({y:Yc(0),t:"0"})}
    ctx.restore();top+=subH});

  // Achsen
  ctx.fillStyle=th.axis;ctx.fillRect(pw,0,AX,H);ctx.fillRect(0,H-TA,pw,TA);
  // ▲▼ der unteren Fenster in der Preisskala (dort liegt nichts darüber)
  (S._pBtn||[]).forEach(b=>{ctx.fillStyle=th.grid;ctx.fillRect(b.x+1,b.y+1,b.w-2,b.h-2);font(10,1);ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=th.txt;ctx.fillText(b.d<0?"▲":"▼",b.x+b.w/2,b.y+b.h/2+.5)});line(pw,0,pw,H,th.grid,1);line(0,H-TA,W,H-TA,th.grid,1);
  panes.forEach(p=>line(pw,p.top,W,p.top,th.grid,1));
  font(10);ctx.fillStyle=th.txt;ctx.textAlign="left";for(let v=Math.ceil(lo/st)*st;v<=hi;v+=st){const y=Y(v);if(y>8&&y<mainH-8)ctx.fillText(AXF(v),pw+6,y)}
  axQ.forEach(a=>{if(a.y<a.a+7||a.y>a.b-5)return;ctx.fillStyle=th.txt;ctx.fillText(a.t,pw+6,a.y)});
  ctx.textAlign="center";let lastDay=null;
  for(let i=Math.ceil(from/step)*step;i<=to;i+=step){if(i<0||i>last)continue;const d=new Date(k[i].t),day=d.toDateString();
    const txt=((TFMS[tf]||0)<864e5&&day!==lastDay)?tlab(k[i].t,"1d"):tlab(k[i].t,tf);lastDay=day;ctx.fillText(txt,X(i),H-TA/2)}
  // Preis-Schilder
  tags.push({y:Y(price),col:price>=k[last].o?th.up:th.red,t:fmt(price),main:1});
  tags.filter(t=>!t.off||t.main).sort((a,b)=>a.y-b.y).reduce((prev,t)=>{const y=Math.max(t.y,prev+15);tagDraw(ctx,pw,y,t.col,t.t,AX,th,t.main);
    // Restzeit der laufenden Kerze direkt unter dem Kurs (wie in TradingView)
    if(t.main&&S.cd){tagDraw(ctx,pw,y+14,t.col,S.cd,AX,th,true);return y+14}return y},-99);
  subTags.forEach(t=>{if(t.y>=t.a+8&&t.y<=t.b-8)tagDraw(ctx,pw,t.y,t.col,t.t,AX,th,true)});
  if(Y(price)>=mT&&Y(price)<=mB)line(0,Y(price),pw,Y(price),price>=k[last].o?th.up:th.red,1,[1,3]);

  // Fadenkreuz
  const L={minS,pnames:{rsi:"RSI",macd:"MACD",risk:"Risiko",heat:"Hitze",mcvd:"Kaufdruck je Börse"},pw,mainH,panes,X,Y,P,cw,from,to,i0,i1,TA,H,W,lo,hi,mT,mB,AX,lbR,pBtn:S._pBtn||[],scale:LOG?"log":SC,AXF};
  // Fadenkreuz auch rechts von der letzten Kerze (Zukunft) und links davon, wie in TradingView
  if(S.cross){const {x,y}=S.cross;const i=Math.round(from+x/cw-0.5);if(i>=0&&x<pw&&x>=0){const cx=X(i);line(cx,0,cx,H-TA,th.cross,1,[3,3]);
      if(y<mainH){line(0,y,pw,y,th.cross,1,[3,3]);tagDraw(ctx,pw,y,th.grey,AXF(P(y)),AX,th,true)}
      // waagerechte Linie auch in den unteren Fenstern (RSI, MACD, Risiko, Hitze) mit dem Wert an der Skala
      else{const pn=panes.find(q=>!q.mini&&y>q.top&&y<q.top+q.h);if(pn){line(0,y,pw,y,th.cross,1,[3,3]);if(pn.V){const [a,b,va,vb,f]=pn.V;tagDraw(ctx,pw,y,th.grey,f(va+(y-a)/((b-a)||1)*(vb-va)),AX,th,true)}}}
      const st=last>0?k[last].t-k[last-1].t:0,tt=i<=last?k[i].t:k[last].t+(i-last)*st;
      font(10,1);const tl=tlab(tt,tf,true),tw=ctx.measureText(tl).width+12;ctx.fillStyle=th.grey;ctx.fillRect(cx-tw/2,H-TA+2,tw,TA-4);ctx.fillStyle="#fff";ctx.textAlign="center";ctx.fillText(tl,cx,H-TA/2);if(i<=last)L.ci=i}}
  return L}
// Schrift auf farbigem Grund: hell oder dunkel, je nachdem, was den größeren Kontrast hat
const INK={};function inkOn(c){if(INK[c])return INK[c];let r=null,m=/^#([0-9a-f]{6})$/i.exec(c);if(m)r=[0,2,4].map(i=>parseInt(m[1].substr(i,2),16));else if((m=/^rgba?\(([^)]+)\)/.exec(c)))r=m[1].split(",").slice(0,3).map(Number);if(!r)return"#0e131b";
  const l=r.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4}),L=.2126*l[0]+.7152*l[1]+.0722*l[2];return INK[c]=1.05/(L+.05)>(L+.05)/.0565?"#fff":"#0e131b"}
function tagDraw(ctx,pw,y,col,t,AX,th,strong){ctx.font=`600 10px "JetBrains Mono",ui-monospace,monospace`;const h=14;ctx.fillStyle=col;
  ctx.globalAlpha=strong?1:0.9;ctx.fillRect(pw+1,y-h/2,AX-2,h);ctx.globalAlpha=1;ctx.fillStyle=inkOn(col);ctx.textAlign="left";ctx.fillText(t,pw+5,y+0.5)}

// ---------- Bot-Analyse (Text) ----------
function summary(k,I,cfg,tf){const out=[],last=k.length-1,p=k[last].c;if(!I.pv)return[{t:"Daten",v:"Zu wenige Kerzen für eine Analyse."}];
  if(I.ms){const tr=I.ms.trend,ev=I.ms.ev[I.ms.ev.length-1];out.push({t:"Marktstruktur",v:tr===1?"Aufwärtstrend (höhere Hochs/Tiefs)":tr===-1?"Abwärtstrend (tiefere Hochs/Tiefs)":"keine klare Richtung",c:tr===1?"up":tr===-1?"down":"",
    s:ev?`letzter ${ev.ch?"CHoCH":"BOS"} vor ${last-ev.bar} Kerzen bei ${fmt(ev.piv.p)}`:""})}
  const gz=I.gz;if(gz&&gz.lv){const lab={gz:"in der Golden Zone",near:"nah an der Golden Zone (0,5–0,618)",deep:"hinter der Golden Zone (0,786–1,0)",inv:"unter 1,0 – Bewegung gefährdet",trend:"noch keine Korrektur (über 0,5)",tp1:"über TP1",tp2:"über TP2"}[gz.cat]||"–";
    out.push({t:"Golden Zone",v:`${gz.dir===1?"Long":"Short"} · ${lab}`,c:gz.cat==="gz"?"gold":"",s:`Zone ${fmt(Math.min(gz.lv.g1,gz.lv.g2))} – ${fmt(Math.max(gz.lv.g1,gz.lv.g2))} · TP1 ${fmt(gz.lv.tp1)} · Ungültig ${fmt(gz.lv.l)}`})}
  const df=I.dfib;if(cfg.dfib&&cfg.dfib.on&&df){const isL=df.isLong[last],ret=df.lv.map((r,q)=>({r,p:df.v[q][last]})).filter(x=>x.p!=null);
    const ab=ret.filter(x=>x.p>=p).sort((a,b)=>a.p-b.p)[0],be=ret.filter(x=>x.p<p).sort((a,b)=>b.p-a.p)[0],fm=x=>String(+x.toFixed(3)).replace(".",",");
    let inZ=false;if(df.zv){const a=df.zv[0][last],b=df.zv[1][last];inZ=a!=null&&p>=Math.min(a,b)&&p<=Math.max(a,b)}
    out.push({t:"Dyn. Fibonacci (BSI)",v:`${isL?"Long":"Short"}-Fib${inZ?" · Kurs in der Golden Zone":""}`,c:inZ?"gold":isL?"up":"down",
      s:`${be?`darunter ${fm(be.r)} bei ${fmt(be.p)}`:"unter allen Leveln"} · ${ab?`darüber ${fm(ab.r)} bei ${fmt(ab.p)}`:"über allen Leveln"}`})}
  const sk=I.sk;if(cfg.sk.on){if(sk&&sk.dir){const ph=sk.phase===1?"Phase 1 – warten, A noch nicht gebrochen":!sk.goal?`A gebrochen – Korrektur B→C bei ${nf(sk.r*100,1)} %`:`Ziel erreicht – Gesamtkorrektur 0→C bei ${nf(sk.r*100,1)} %`;
      out.push({t:"SK-System",v:`${sk.dir===1?"Long":"Short"}-Struktur · ${ph}`,c:sk.cat==="entry"?"gold":"",s:sk.phase===1?`Bruch von A bei ${fmt(sk.P.a)} · ungültig ${sk.dir===1?"unter":"über"} B ${fmt(sk.P.b)}`:!sk.goal?`E1 ${fmt(sk.lv[0.5])} · E4 ${fmt(sk.lv[0.667])} · SL ${fmt(sk.lv[0.786])} · Ziel ${fmt(sk.t161)}`:`50 % ${fmt(sk.lv[0.5])} · 61,8 % ${fmt(sk.lv[0.618])} · 78,6 % ${fmt(sk.lv[0.786])}`})}
    else out.push({t:"SK-System",v:"keine gültige Struktur"})}
  if(I.rsi){const r=I.rsi[last];const d=I.div&&I.div.length?I.div[I.div.length-1]:null;
    out.push({t:"RSI",v:r==null?"–":`${nf(r,1)} ${r>=(+cfg.rsi.hi||70)?"· überkauft":r<=(+cfg.rsi.lo||30)?"· überverkauft":""}`,c:r==null?"":r>=(+cfg.rsi.hi||70)?"down":r<=(+cfg.rsi.lo||30)?"up":"",
      s:d&&last-d.b<=20?`${d.t===1?"bullische":"bärische"} Divergenz vor ${last-d.b} Kerzen`:"keine frische Divergenz"})}
  const mas=(I.ma||[]).filter(m=>m&&m.v[last]!=null);if(mas.length)out.push({t:"Gleitende Durchschnitte",v:mas.map(m=>`${p>=m.v[last]?"über":"unter"} ${m.lab}`).join(" · "),s:""});
  if(I.tl&&I.tl.length){out.push({t:"Trendlinien",v:I.tl.map(t=>{const v=t.a.p+t.sl*(last-t.a.i);return`${t.sup?"Unterstützung":"Widerstand"} ${fmt(v)} (${pct((v/p-1)*100)})`}).join(" · ")})}
  if(I.sr){const a=I.sr.filter(z=>z.lo>p).sort((x,y)=>x.lo-y.lo)[0],b=I.sr.filter(z=>z.hi<p).sort((x,y)=>y.hi-x.hi)[0];
    out.push({t:"S/R-Zonen",v:`${b?`Unterstützung ${fmt(b.lo)}–${fmt(b.hi)}`:"keine Unterstützung"} · ${a?`Widerstand ${fmt(a.lo)}–${fmt(a.hi)}`:"kein Widerstand"}`})}
  const near=(arr,name)=>{if(!arr||!arr.length)return;const b=arr.filter(o=>o.t===1).sort((x,y)=>y.top-x.top)[0],s2=arr.filter(o=>o.t===-1).sort((x,y)=>x.bot-y.bot)[0];
    out.push({t:name,v:`${b?`bullisch ${fmt(b.bot)}–${fmt(b.top)}`:"kein bullischer"} · ${s2?`bärisch ${fmt(s2.bot)}–${fmt(s2.top)}`:"kein bärischer"}`})};
  near(I.ob,"Orderblöcke");near(I.lsob&&I.lsob.filter(o=>o.end==null),"LSOB");
  if(I.risk){const r=I.riskNow!=null?I.riskNow:I.risk[last];if(r!=null)out.push({t:"Risiko",v:`${nf(r,3)} · ${r<.2?"sehr niedrig – historisch günstig":r<.4?"niedrig":r<.6?"mittel":r<.8?"hoch":"sehr hoch – historisch teuer"}`,c:r<.4?"up":r>=.6?"down":""})}
  if(I.heat){const h=I.heatNow!=null?I.heatNow:I.heat[last];if(h!=null)out.push({t:"Hitze",v:`${nf(h,2)} · ${heatTxt(h,I.heatTh)}`,s:I.heatAvg?`20-Wochen-Schnitt ${fmt(I.heatAvg)}`:""})}
  if(I.liq&&I.liq.length){const s=I.liq[I.liq.length-1];out.push({t:"Liquidität",v:`${s.t===1?"Tief":"Hoch"} bei ${fmt(s.lvl)} abgeholt vor ${last-s.i} Kerzen`,c:s.t===1?"up":"down"})}
  return out}


// ---------- Zeichnungen (Werkzeuge) ----------
const DFIB=[0,0.5,0.559,0.618,0.667,0.786,0.886,1];
const FIBX=[0,1.618,1.809,2,2.618];
// Trendlinie: Enden nach „verlängern links/rechts“ (altes „verlängern“ = in Zeichenrichtung)
function tlEnds(d,x1,y1,x2,y2,pw){let xa=x1,ya=y1,xb=x2,yb=y2;if(xb<xa){xa=x2;ya=y2;xb=x1;yb=y1}if(xb===xa)return[xa,ya,xb,yb];
  const sl=(yb-ya)/(xb-xa),old=d.ext&&d.extL==null&&d.extR==null,eR=d.extR||(old&&x2>x1),eL=d.extL||(old&&x2<x1);
  if(eR){yb=yb+sl*(pw-xb);xb=pw}if(eL){ya=ya-sl*xa;xa=0}return[xa,ya,xb,yb]}
// Fibonacci-Level einer Zeichnung: eigene (d.lv, nur eingeschaltete) oder Standard
// Heikin-Ashi-Kerzen (geglättet, nur für die Anzeige)
function haOf(k){const o=new Array(k.length);for(let i=0;i<k.length;i++){const x=k[i],c=(x.o+x.h+x.l+x.c)/4,op=i?(o[i-1].o+o[i-1].c)/2:(x.o+x.c)/2;o[i]={t:x.t,o:op,c,h:Math.max(x.h,op,c),l:Math.min(x.l,op,c),v:x.v}}return o}
function fibLv(d,def){return d.lv&&d.lv.length?d.lv.filter(l=>l&&l.on!==false&&isFinite(l.v)):def.map(v=>({v}))}
// Handy/Tablet (Finger): größere Anfasspunkte
const COARSE=typeof matchMedia==="function"&&matchMedia("(pointer:coarse)").matches;
function dwXY(L,k,tf){const X=t=>(tIdx(k,t,tf)-L.from+0.5)*L.cw;return{X,Y:L.Y,T:x=>idxT(k,L.from+x/L.cw-0.5,tf),P:L.P}}
// Bezugskerze einer Long/Short-Position: Markierung unter (Long) bzw. über (Short) der Kerze
function posRef(d,k,tf,Y){if(d.ref==null||!k.length)return null;const i=Math.max(0,Math.min(k.length-1,Math.round(tIdx(k,d.ref,tf)))),q=k[i],lg=d.tp>d.pts[0].p;return{q,lg,y:lg?Y(q.l)+16:Y(q.h)-16}}
function dwHandles(d,L,k,tf){const {X,Y}=dwXY(L,k,tf),p=d.pts;
  if(d.type==="pos"){const H=[{h:"e",x:X(p[0].t),y:Y(p[0].p)},{h:"tp",x:X(p[0].t),y:Y(d.tp)},{h:"sl",x:X(p[0].t),y:Y(d.sl)},{h:"t2",x:X(d.t2),y:Y(p[0].p)}];const R=posRef(d,k,tf,Y);if(R)H.push({h:"ref",x:X(R.q.t),y:R.y});return H}
  if(d.type==="hl")return[{h:0,x:Math.min(L.pw-30,Math.max(30,X(p[0].t))),y:Y(p[0].p)}];
  if(d.type==="brush")return[];
  const hs=p.map((q,i)=>({h:i,x:X(q.t),y:Y(q.p)}));
  // Rechteck & Co.: zusätzlich die beiden anderen Ecken und Griffe in der Mitte jeder Seite (nur Breite bzw. nur Höhe ändern)
  if(p.length>1&&["rect","ell","prange","drange","measure","vpr"].includes(d.type)){const x0=X(p[0].t),x1=X(p[1].t),y0=Y(p[0].p),y1=Y(p[1].p),mx=(x0+x1)/2,my=(y0+y1)/2;
    if(d.type==="vpr"){const yy=Math.min(L.mainH-30,Math.max(30,L.mainH/2));return[{h:"x0",x:x0,y:yy,s:1},{h:"x1",x:x1,y:yy,s:1}]}
    hs.push({h:"c01",x:x0,y:y1},{h:"c10",x:x1,y:y0},{h:"x0",x:x0,y:my,s:1},{h:"x1",x:x1,y:my,s:1},{h:"y0",x:mx,y:y0,s:1},{h:"y1",x:mx,y:y1,s:1})}
  if(d.type==="chan"&&p.length>1)hs.push({h:"off",x:(X(p[0].t)+X(p[1].t))/2,y:Y((p[0].p+p[1].p)/2+d.off)});
  return hs}
function segDist(px,py,x1,y1,x2,y2){const dx=x2-x1,dy=y2-y1,l=dx*dx+dy*dy;let t=l?((px-x1)*dx+(py-y1)*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(px-(x1+t*dx),py-(y1+t*dy))}
// Info-Kästchen der zuletzt gezeichneten Zeichnungen (für Treffer und zum Verschieben): id → {x,y,w,h}
const LBOX={};
function dwHit(d,L,k,tf,x,y){const {X,Y}=dwXY(L,k,tf),p=d.pts,tol=7;
  {const b=LBOX[d.id];if(b&&x>=b.x-3&&x<=b.x+b.w+3&&y>=b.y-3&&y<=b.y+b.h+3)return true}
  if(typeof window!=="undefined"&&window.DW2&&DW2.draw[d.type])return DW2.hit(d,p.map(q=>({x:X(q.t),y:Y(q.p)})),x,y,{LB:LBOX});
  switch(d.type){
    case"hl":return Math.abs(y-Y(p[0].p))<tol;
    case"ray":return Math.abs(y-Y(p[0].p))<tol&&x>=X(p[0].t)-tol;
    case"vl":return Math.abs(x-X(p[0].t))<tol;
    case"xl":return Math.abs(x-X(p[0].t))<tol||Math.abs(y-Y(p[0].p))<tol;
    case"text":{return Math.abs(x-X(p[0].t)-30)<40&&Math.abs(y-Y(p[0].p))<10}
    case"tl":{const e=tlEnds(d,X(p[0].t),Y(p[0].p),X(p[1].t),Y(p[1].p),L.pw);return segDist(x,y,e[0],e[1],e[2],e[3])<tol}
    case"info":return segDist(x,y,X(p[0].t),Y(p[0].p),X(p[1].t),Y(p[1].p))<tol;
    case"plabel":{const ax=X(p[0].t),ay=Y(p[0].p);return(x>=ax-6&&x<=ax+150&&y>=ay-34&&y<=ay+6)}
    case"aup":case"adn":{const ax=X(p[0].t),ay=Y(p[0].p),s=d.type==="aup"?1:-1;return Math.abs(x-ax)<14&&(y-ay)*s>-6&&(y-ay)*s<34}
    case"tri":{const xs=p.map(q=>X(q.t)),ys=p.map(q=>Y(q.p));return x>=Math.min(...xs)-tol&&x<=Math.max(...xs)+tol&&y>=Math.min(...ys)-tol&&y<=Math.max(...ys)+tol}
    case"note":{const bx=X(p[1].t),by=Y(p[1].p);return(Math.abs(x-bx)<70&&Math.abs(y-by)<14)||segDist(x,y,X(p[0].t),Y(p[0].p),bx,by)<tol}
    case"chan":{const o=Y(p[0].p+d.off)-Y(p[0].p);return segDist(x,y,X(p[0].t),Y(p[0].p),X(p[1].t),Y(p[1].p))<tol||segDist(x,y,X(p[0].t),Y(p[0].p)+o,X(p[1].t),Y(p[1].p)+o)<tol}
    case"arrow":return segDist(x,y,X(p[0].t),Y(p[0].p),X(p[1].t),Y(p[1].p))<tol;
    // Fib-Retracement: nur Level-Linien (mit Beschriftung) und die gestrichelte Verbindung treffen – nicht die ganze Fläche, sonst verdeckt sie Zeichnungen darunter (z. B. 0-A-B-C)
    case"fib":{if(p.length<2)return false;const pw=L.pw,eL=d.fext==="l"||d.fext==="b",eR=d.fext==="r"||d.fext==="b",x0=X(p[1].t),xL=X(k[k.length-1].t),lv0=d.live!=null,
        xa=eL?0:lv0?Math.min(x0,xL):Math.min(X(p[0].t),X(p[1].t)),xb=eR?pw:(lv0?Math.max(x0,xL):Math.max(X(p[0].t),X(p[1].t)))+40+(eR?0:150);
      if(segDist(x,y,X(p[0].t),Y(p[0].p),X(p[1].t),Y(p[1].p))<tol)return true;if(x<xa-tol||x>xb)return false;
      for(const l of fibLv(d,DFIB)){if(Math.abs(Y(p[1].p+(p[0].p-p[1].p)*l.v)-y)<tol)return true}return false}
    case"brush":case"abc":case"w5":case"abcd":case"xabcd":case"hs":{for(let i=1;i<p.length;i++)if(segDist(x,y,X(p[i-1].t),Y(p[i-1].p),X(p[i].t),Y(p[i].p))<tol)return true;return false}
    case"fibx":{if(p.length<3)return false;const xs=p.map(q=>X(q.t)),ys=p.map(q=>Y(q.p)),dd=p[1].p-p[0].p,lv=fibLv(d,FIBX).map(l=>Y(p[2].p+dd*l.v));
      return x>=Math.min(...xs)-tol&&x<=Math.max(...xs)+90&&y>=Math.min(...ys,...lv)-tol&&y<=Math.max(...ys,...lv)+tol}
    case"pos":{const x1=X(p[0].t),x2=X(d.t2),ys=[Y(d.tp),Y(d.sl)];return x>=Math.min(x1,x2)&&x<=Math.max(x1,x2)&&y>=Math.min(...ys)&&y<=Math.max(...ys)}
    default:{const xs=[X(p[0].t),X(p[1].t)],ys=[Y(p[0].p),Y(p[1].p)];return x>=Math.min(...xs)-tol&&x<=Math.max(...xs)+tol&&y>=Math.min(...ys)-tol&&y<=Math.max(...ys)+tol}}}
// Datum und Uhrzeit der Kerze, an der eine Zeichnung angesetzt ist (Ortszeit; Jahr nur, wenn es nicht das laufende ist; ab Tageskerzen ohne Uhrzeit)
function zeitTxt(t,k,tf){const d=new Date(t);if(!isFinite(d.getTime()))return"";const z=n=>String(n).padStart(2,"0"),n=k.length,tag=tf&&TFMS[tf]?TFMS[tf]>=864e5:n>2&&Math.min(k[n-1].t-k[n-2].t,k[1].t-k[0].t)>=864e5,j=d.getFullYear()!==new Date().getFullYear();
  return z(d.getDate())+"."+z(d.getMonth()+1)+"."+(j||tag?String(d.getFullYear()).slice(2):"")+(tag?"":" "+z(d.getHours())+":"+z(d.getMinutes()))}
// Name des Zeitrahmens, auf dem gezeichnet wurde: 4h -> 4H, 15m bleibt (wie auf den Knöpfen oben)
const tfTxt=tf=>tf?String(tf).replace(/[hdw]$/,c=>c.toUpperCase()):"";
const OHNEZ=new Set(["emoji","table"]),BUCHST=new Set(["abc","w5","abcd","xabcd","hs","tripat","drives","ewtri","ewwxy","ewwxz"]); // BUCHST: Buchstabe am Punkt, die Zeit rückt weiter weg
function drawDrawings(ctx,L,k,tf,list,sel,th,zeit){if(!L||!list||!list.length)return;const {X,Y}=dwXY(L,k,tf),pw=L.pw;
  ctx.save();ctx.beginPath();ctx.rect(0,0,pw,L.mainH);ctx.clip();
  const ln=(x1,y1,x2,y2,c,w,dash)=>{ctx.beginPath();ctx.strokeStyle=c;ctx.lineWidth=w;ctx.setLineDash(dash||[]);ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.setLineDash([])};
  const tx=(t,x,y,c,al,bold)=>{ctx.font=`${bold?"700 ":"600 "}11px "JetBrains Mono",ui-monospace,monospace`;ctx.textAlign=al||"left";ctx.textBaseline="middle";ctx.fillStyle=c;ctx.fillText(t,x,y)};
  for(const q in LBOX)delete LBOX[q];
  // Info-Kästchen: um d.lx/d.ly verschoben (im Chart ziehen oder im Einstellungsfenster), dünne Linie zurück zum Ursprung
  const box=(d,x,y,w,h,fixed)=>{let bx=x,by=y;if(!fixed&&(d.lx||d.ly)){bx+=+d.lx||0;by+=+d.ly||0;ln(x+w/2,y+h/2,bx+w/2,by+h/2,ra(d.col||"#f0a33a",.45),1,[3,3])}LBOX[d.id]={x:bx,y:by,w,h,fx:!!fixed};return{x:bx,y:by,w,h}};
  const H={ctx,X,Y,ln,tx,ra,fmt,nf,pw,L,k,tf,th,tIdx,F:1,LB:LBOX,box};
  list.forEach(d=>{const p=d.pts,c=d.col||"#f0a33a",w=+d.w||2,ds={d:[7,5],p:[2,4]}[d.ds]||[];if(!p||!p.length)return;
    if(typeof window!=="undefined"&&window.DW2&&DW2.draw[d.type])DW2.draw[d.type](H,d,p.map(q=>({x:X(q.t),y:Y(q.p)})),c,w,ds);else switch(d.type){
      case"tl":{const e=tlEnds(d,X(p[0].t),Y(p[0].p),X(p[1].t),Y(p[1].p),pw);ln(e[0],e[1],e[2],e[3],c,w,ds);
        if(d.lbl){const xe=Math.min(e[2],pw-4);tx(fmt(L.P(e[3])),xe-4,e[3]-9,c,"right")}
        if(d.text)tx(d.text,(X(p[0].t)+X(p[1].t))/2,(Y(p[0].p)+Y(p[1].p))/2-10,c,"center",1);break}
      case"info":{if(p.length<2)break;const x1=X(p[0].t),x2=X(p[1].t),y1=Y(p[0].p),y2=Y(p[1].p);ln(x1,y1,x2,y2,c,w,ds);
        const pc=(p[1].p/p[0].p-1)*100,bars=Math.round(tIdx(k,p[1].t,tf)-tIdx(k,p[0].t,tf)),ms=Math.abs(p[1].t-p[0].t),dd=Math.floor(ms/864e5),hh=Math.floor(ms%864e5/36e5),mm=Math.round(ms%36e5/6e4);
        const t1=`${fmt(p[1].p-p[0].p)} (${pc>=0?"+":""}${nf(pc,2)} %)`,t2=`${Math.abs(bars)} Kerzen · ${dd?dd+" T ":""}${hh?hh+" Std ":""}${!dd&&mm?mm+" Min":""}`.trim();
        ctx.font='700 11px "JetBrains Mono",monospace';const tw=Math.max(ctx.measureText(t1).width,ctx.measureText(t2).width),B=box(d,x2+10,y2-17,tw+12,34),bx=B.x,by=B.y;
        ctx.fillStyle=th.bg;ctx.globalAlpha=.88;ctx.fillRect(bx,by,tw+12,34);ctx.globalAlpha=1;ctx.strokeStyle=c;ctx.lineWidth=1;ctx.strokeRect(bx+.5,by+.5,tw+12,34);tx(t1,bx+6,by+10,c,null,1);tx(t2,bx+6,by+24,th.txt);break}
      case"plabel":{const ax=X(p[0].t),ay=Y(p[0].p),fs=+d.fs||12,t=(d.text?d.text+" ":"")+fmt(p[0].p);ctx.font=`700 ${fs}px "JetBrains Mono",ui-monospace,monospace`;const tw=ctx.measureText(t).width,hh=fs+8,bx=ax+10,by=ay-hh-8;
        ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx+2,by+hh);ctx.lineTo(bx+14,by+hh);ctx.closePath();ctx.fill();ctx.fillRect(bx,by,tw+12,hh);ctx.beginPath();ctx.arc(ax,ay,2.5,0,7);ctx.fill();
        ctx.textAlign="left";ctx.textBaseline="middle";const q=hexRgb(c);ctx.fillStyle=q&&(0.299*q[0]+0.587*q[1]+0.114*q[2])/255>0.6?"#0e131b":"#fff";ctx.fillText(t,bx+6,by+hh/2+.5);break}
      case"note":{if(p.length<2)break;const ax=X(p[0].t),ay=Y(p[0].p),bx=X(p[1].t),by=Y(p[1].p),fs=+d.fs||12,t=d.text||"Notiz";ctx.font=`700 ${fs}px Archivo,system-ui,sans-serif`;const tw=ctx.measureText(t).width,hh=fs+10;
        ln(ax,ay,bx,by,c,1.5);ctx.fillStyle=c;ctx.beginPath();ctx.arc(ax,ay,3,0,7);ctx.fill();
        ctx.fillStyle=th.bg;ctx.fillRect(bx-tw/2-8,by-hh/2,tw+16,hh);ctx.strokeStyle=c;ctx.lineWidth=1.5;ctx.strokeRect(bx-tw/2-8,by-hh/2,tw+16,hh);
        ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=th.fg;ctx.fillText(t,bx,by+.5);break}
      case"vpr":{if(p.length<2)break;const i0=Math.max(0,Math.round(Math.min(tIdx(k,p[0].t,tf),tIdx(k,p[1].t,tf)))),i1=Math.min(k.length-1,Math.round(Math.max(tIdx(k,p[0].t,tf),tIdx(k,p[1].t,tf)))),xa=Math.min(X(p[0].t),X(p[1].t)),xb=Math.max(X(p[0].t),X(p[1].t));
        ctx.strokeStyle=ra(c,.6);ctx.lineWidth=1;ctx.setLineDash([4,4]);ctx.strokeRect(xa,0,xb-xa,L.mainH);ctx.setLineDash([]);if(i1<=i0)break;
        const V=vprofile(k,i0,i1,+d.vr||40,+d.vva||70);if(!V){tx("kein Volumen",xa+6,14,c);break}
        const wMax=Math.max(30,(xb-xa)*.45);V.b.forEach((v,r)=>{if(!v)return;const ya=Y(V.lo+(r+1)*V.step),yb=Y(V.lo+r*V.step),inVA=r>=V.a&&r<=V.z;ctx.fillStyle=ra(c,r===V.poc?.7:inVA?.38:.18);ctx.fillRect(xa,ya,v/V.max*wMax,Math.max(1,yb-ya-.5))});
        [[V.pocP,"POC",1.5,[]],[V.vah,"VAH",1,[5,4]],[V.val,"VAL",1,[5,4]]].forEach(([pv,nm,lw,da])=>{const y=Y(pv);ln(xa,y,xb,y,c,lw,da);tx(`${nm} ${fmt(pv)}`,xb+4,y,c)});break}
      case"arrow":{const x1=X(p[0].t),y1=Y(p[0].p),x2=X(p[1].t),y2=Y(p[1].p),a=Math.atan2(y2-y1,x2-x1),hl=8+w*2;ln(x1,y1,x2,y2,c,w,ds);
        ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-hl*Math.cos(a-.45),y2-hl*Math.sin(a-.45));ctx.lineTo(x2-hl*Math.cos(a+.45),y2-hl*Math.sin(a+.45));ctx.closePath();ctx.fill();break}
      case"ell":{const x1=X(p[0].t),x2=X(p[1].t),y1=Y(p[0].p),y2=Y(p[1].p);ctx.beginPath();ctx.ellipse((x1+x2)/2,(y1+y2)/2,Math.abs(x2-x1)/2||1,Math.abs(y2-y1)/2||1,0,0,7);ctx.fillStyle=ra(d.fill||c,(d.fop!=null?+d.fop:13)/100);ctx.fill();ctx.strokeStyle=c;ctx.lineWidth=w;ctx.setLineDash(ds);ctx.stroke();ctx.setLineDash([]);break}
      case"brush":{if(p.length<2)break;ctx.save();ctx.beginPath();ctx.strokeStyle=c;ctx.lineWidth=d.hl?w*6:w;if(d.hl)ctx.globalAlpha=.35;ctx.lineJoin="round";ctx.lineCap="round";ctx.setLineDash(d.hl?[]:ds);p.forEach((q,i)=>i?ctx.lineTo(X(q.t),Y(q.p)):ctx.moveTo(X(q.t),Y(q.p)));ctx.stroke();ctx.restore();break}
      case"aup":case"adn":{const ax=X(p[0].t),ay=Y(p[0].p),s=d.type==="aup"?1:-1,g=4*s;ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(ax,ay+g);ctx.lineTo(ax-9,ay+g+13*s);ctx.lineTo(ax-3.5,ay+g+13*s);ctx.lineTo(ax-3.5,ay+g+27*s);ctx.lineTo(ax+3.5,ay+g+27*s);ctx.lineTo(ax+3.5,ay+g+13*s);ctx.lineTo(ax+9,ay+g+13*s);ctx.closePath();ctx.fill();
        if(d.text)tx(d.text,ax,ay+g+38*s,c,"center",1);break}
      case"tri":{ctx.beginPath();p.forEach((q,i)=>i?ctx.lineTo(X(q.t),Y(q.p)):ctx.moveTo(X(q.t),Y(q.p)));if(p.length>2){ctx.closePath();ctx.fillStyle=ra(d.fill||c,(d.fop!=null?+d.fop:15)/100);ctx.fill()}ctx.strokeStyle=c;ctx.lineWidth=w;ctx.setLineDash(ds);ctx.stroke();ctx.setLineDash([]);break}
      case"prange":case"drange":{if(p.length<2)break;const x1=X(p[0].t),x2=X(p[1].t),y1=Y(p[0].p),y2=Y(p[1].p),pr=d.type==="prange",up=pr?p[1].p>=p[0].p:x2>=x1,col=up?"#5b9bff":"#ff6b5e",xa=Math.min(x1,x2),xb=Math.max(x1,x2),ya=Math.min(y1,y2),yb=Math.max(y1,y2);
        ctx.fillStyle=ra(col,.14);ctx.fillRect(xa,ya,xb-xa,yb-ya);ln(xa,y1,xb,y1,col,1);ln(xa,y2,xb,y2,col,1);ln(x1,ya,x1,yb,col,1);ln(x2,ya,x2,yb,col,1);
        const mx=(x1+x2)/2,my=(y1+y2)/2;if(pr)ln(mx,y1,mx,y2,col,1.5);else ln(x1,my,x2,my,col,1.5);
        const ex=pr?mx:x2,ey=pr?y2:my,a=Math.atan2(ey-(pr?y1:my),ex-(pr?mx:x1));ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(ex,ey);ctx.lineTo(ex-8*Math.cos(a-.5),ey-8*Math.sin(a-.5));ctx.lineTo(ex-8*Math.cos(a+.5),ey-8*Math.sin(a+.5));ctx.closePath();ctx.fill();
        let t;if(pr){const pc=(p[1].p/p[0].p-1)*100;t=`${fmt(p[1].p-p[0].p)} (${pc>=0?"+":""}${nf(pc,2)} %)`}else{const bars=Math.round(tIdx(k,p[1].t,tf)-tIdx(k,p[0].t,tf)),ms=Math.abs(p[1].t-p[0].t),dd=Math.floor(ms/864e5),hh=Math.floor(ms%864e5/36e5),mm=Math.round(ms%36e5/6e4);t=`${bars} Kerzen · ${dd?dd+" T ":""}${hh?hh+" Std ":""}${!dd&&mm?mm+" Min":""}`.trim()}
        ctx.font='700 11px "JetBrains Mono",monospace';const tw=ctx.measureText(t).width,B=box(d,mx-tw/2-6,pr?(up?ya-19:yb+4):yb+4,tw+12,15);ctx.fillStyle=col;ctx.fillRect(B.x,B.y,tw+12,15);tx(t,B.x+6,B.y+7.5,"#fff");break}
      case"fibx":{if(p.length<2)break;ln(X(p[0].t),Y(p[0].p),X(p[1].t),Y(p[1].p),ra(c,.6),1,[4,4]);if(p.length<3)break;ln(X(p[1].t),Y(p[1].p),X(p[2].t),Y(p[2].p),ra(c,.6),1,[4,4]);
        const dd=p[1].p-p[0].p,eL=d.fext==="l"||d.fext==="b",eR=d.fext==="r"||d.fext==="b",xa=eL?0:X(p[2].t),xb=eR?pw:Math.max(X(p[2].t)+60,X(p[2].t)+Math.abs(X(p[1].t)-X(p[0].t)));
        fibLv(d,FIBX).forEach(l=>{const v=l.v,pv=p[2].p+dd*v,y=Y(pv),main=v===1||v===1.618,cc=l.c||c,t=`${nf(v*100,1).replace(",0","")} %`+(d.fpx!==false?` (${fmt(pv)})`:"");ln(xa,y,xb,y,main||l.c?cc:ra(cc,.75),main?1.5:1,v===0?[3,3]:ds);if(eR)tx(t,pw-6,y-8,cc,"right");else tx(t,xb+4,y,cc)});
        if(!d.lv){ctx.fillStyle=ra(c,.1);const za=Y(p[2].p+dd*1.272),zb=Y(p[2].p+dd*1.618);ctx.fillRect(xa,Math.min(za,zb),xb-xa,Math.abs(zb-za))}break}
      case"abcd":case"xabcd":case"hs":{const P2=p.map(q=>({x:X(q.t),y:Y(q.p),p:q.p}));
        const lab=d.type==="abcd"?["A","B","C","D"]:d.type==="xabcd"?["X","A","B","C","D"]:["","LS","","H","","RS",""];
        if(d.type==="xabcd"&&P2.length>=3){ctx.fillStyle=ra(c,.12);ctx.beginPath();ctx.moveTo(P2[0].x,P2[0].y);ctx.lineTo(P2[1].x,P2[1].y);ctx.lineTo(P2[2].x,P2[2].y);ctx.closePath();ctx.fill();
          if(P2.length>=5){ctx.beginPath();ctx.moveTo(P2[2].x,P2[2].y);ctx.lineTo(P2[3].x,P2[3].y);ctx.lineTo(P2[4].x,P2[4].y);ctx.closePath();ctx.fill()}}
        ctx.beginPath();ctx.strokeStyle=c;ctx.lineWidth=w;ctx.setLineDash(ds);P2.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));ctx.stroke();ctx.setLineDash([]);
        // Verhältnisse der Schenkel (wie in TradingView) gestrichelt mit Zahl
        const rat=(a,b,e,f)=>{if(!P2[f])return;const r=Math.abs(p[f].p-p[e].p)/Math.abs(p[b].p-p[a].p||1e-12);ln(P2[a].x,P2[a].y,P2[f].x,P2[f].y,ra(c,.6),1,[4,4]);const mx=(P2[a].x+P2[f].x)/2,my=(P2[a].y+P2[f].y)/2;ctx.font='700 10px "JetBrains Mono",monospace';const t=r.toFixed(3).replace(".",","),tw=ctx.measureText(t).width;ctx.fillStyle=c;ctx.fillRect(mx-tw/2-4,my-7,tw+8,14);tx(t,mx-tw/2,my,"#fff")};
        if(d.type==="abcd"){rat(0,1,1,2);rat(1,2,2,3)}
        if(d.type==="xabcd"){rat(0,1,1,2);rat(1,2,2,3);rat(2,3,3,4);if(P2[4]){const r=Math.abs(p[4].p-p[1].p)/Math.abs(p[1].p-p[0].p||1e-12);const t=r.toFixed(3).replace(".",",");ctx.font='700 10px "JetBrains Mono",monospace';const tw=ctx.measureText(t).width,mx=(P2[0].x+P2[4].x)/2,my=(P2[0].y+P2[4].y)/2;ln(P2[0].x,P2[0].y,P2[4].x,P2[4].y,ra(c,.6),1,[4,4]);ctx.fillStyle=c;ctx.fillRect(mx-tw/2-4,my-7,tw+8,14);tx(t,mx-tw/2,my,"#fff")}}
        // Kopf-Schulter: Nackenlinie durch die beiden Tiefs zwischen Schultern und Kopf, nach rechts verlängert
        if(d.type==="hs"&&P2.length>=5){const a=P2[2],b=P2[4],m=(b.y-a.y)/((b.x-a.x)||1e-9),xe=P2[6]?Math.max(P2[6].x,b.x)+40:b.x+80;ln(a.x,a.y,xe,a.y+m*(xe-a.x),c,Math.max(1,w),[6,4]);ctx.font='600 10px Archivo,system-ui,sans-serif';ctx.fillStyle=c;ctx.textAlign="left";ctx.fillText("Nackenlinie",Math.min(xe,pw-60)-60,a.y+m*(Math.min(xe,pw-60)-60-a.x)-8)}
        P2.forEach((q,i)=>{const t=lab[i];if(!t)return;const pv=P2[i-1]||P2[i+1],up=pv?q.y<=pv.y:true;ctx.font='700 11px "JetBrains Mono",monospace';const tw=ctx.measureText(t).width,y=q.y+(up?-14:14);ctx.fillStyle=th.bg;ctx.fillRect(q.x-tw/2-4,y-8,tw+8,16);ctx.strokeStyle=c;ctx.lineWidth=1;ctx.strokeRect(q.x-tw/2-4+.5,y-8+.5,tw+7,15);ctx.textAlign="center";ctx.fillStyle=c;ctx.fillText(t,q.x,y);ctx.textAlign="left"});break}
      case"abc":case"w5":{const lab=d.type==="abc"?["0","A","B","C"]:["0","1","2","3","4","5"];ctx.beginPath();ctx.strokeStyle=c;ctx.lineWidth=w;ctx.setLineDash(ds);p.forEach((q,i)=>i?ctx.lineTo(X(q.t),Y(q.p)):ctx.moveTo(X(q.t),Y(q.p)));ctx.stroke();ctx.setLineDash([]);
        if(!d.nolab)p.forEach((q,i)=>{const pv=p[i-1]||p[i+1],hi=pv?q.p>=pv.p:true,x=X(q.t),y=Y(q.p)+(hi?-13:13);ctx.beginPath();ctx.arc(x,y,8,0,7);ctx.fillStyle=th.bg;ctx.fill();ctx.strokeStyle=c;ctx.lineWidth=1.5;ctx.stroke();
          ctx.font='700 10.5px "JetBrains Mono",monospace';ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=c;ctx.fillText(lab[i]||"",x,y+.5)});break}
      case"hl":{const y=Y(p[0].p);ln(0,y,pw,y,c,w,ds);const t=fmt(p[0].p);ctx.font='600 10px "JetBrains Mono",monospace';const tw=ctx.measureText(t).width;ctx.fillStyle=c;ctx.fillRect(pw-tw-10,y-7,tw+8,14);tx(t,pw-6,y,"#0e131b","right");break}
      case"ray":{const x1=X(p[0].t),y=Y(p[0].p);ln(x1,y,pw,y,c,w,ds);{const t=fmt(p[0].p);ctx.font='600 11px "JetBrains Mono",monospace';const tw=ctx.measureText(t).width,ty=y<18?y+12:y-12;ctx.fillStyle=th.bg;ctx.globalAlpha=.8;ctx.fillRect(x1+12,ty-7,tw+8,14);ctx.globalAlpha=1;tx(t,x1+16,ty,c)}break}
      case"vl":{const x=X(p[0].t);ln(x,0,x,L.mainH,c,w,[6,4]);break}
      case"xl":{const x=X(p[0].t),y=Y(p[0].p),HH=L.mainH;ln(0,y,pw,y,c,w,ds);ln(x,0,x,HH,c,w,ds);
        const t=fmt(p[0].p);ctx.font='600 10px "JetBrains Mono",monospace';const tw=ctx.measureText(t).width;ctx.fillStyle=c;ctx.fillRect(pw-tw-10,y-7,tw+8,14);tx(t,pw-6,y,"#0e131b","right");
        const tl=tlab(p[0].t,tf,true),lw=ctx.measureText(tl).width;ctx.fillStyle=c;ctx.fillRect(x-lw/2-4,HH-15,lw+8,14);tx(tl,x,HH-8,"#0e131b","center");break}
      case"rect":{const x1=X(p[0].t),x2=X(p[1].t),y1=Y(p[0].p),y2=Y(p[1].p);ctx.fillStyle=ra(d.fill||c,(d.fop!=null?+d.fop:15)/100);ctx.fillRect(Math.min(x1,x2),Math.min(y1,y2),Math.abs(x2-x1),Math.abs(y2-y1));ctx.strokeStyle=c;ctx.lineWidth=w;ctx.setLineDash(ds);ctx.strokeRect(Math.min(x1,x2),Math.min(y1,y2),Math.abs(x2-x1),Math.abs(y2-y1));ctx.setLineDash([]);if(d.mid!==false){const my=(y1+y2)/2;ln(Math.min(x1,x2),my,Math.max(x1,x2),my,ra(c,.75),1,[5,4])}break}
      case"text":{const fs=+d.fs||13,t=d.text||"Text",x=X(p[0].t),y=Y(p[0].p);ctx.font=`700 ${fs}px Archivo,system-ui,sans-serif`;ctx.textAlign="left";ctx.textBaseline="middle";
        if(d.bg){const tw=ctx.measureText(t).width;ctx.fillStyle=th.bg;ctx.globalAlpha=.85;ctx.fillRect(x-5,y-fs/2-4,tw+10,fs+8);ctx.globalAlpha=1}ctx.fillStyle=c;ctx.fillText(t,x,y);break}
      case"fib":{if(p.length<2)break;const eL=d.fext==="l"||d.fext==="b",eR=d.fext==="r"||d.fext==="b",x0=X(p[1].t),xL=X(k[k.length-1].t),lv0=d.live!=null,xa=eL?0:lv0?Math.min(x0,xL):Math.min(X(p[0].t),X(p[1].t)),xb=eR?pw:lv0?Math.max(x0,xL)+40:Math.max(X(p[0].t),X(p[1].t))+40,lv=x=>p[1].p+(p[0].p-p[1].p)*x,LV=fibLv(d,DFIB);
        // Golden Zone: Standard 61,8–66,7 %, wählbar 66,7–78,6 % (d.fgz="b") oder keine Fläche (d.fgz="0")
        const gA=d.fgz==="b"?0.667:0.618,gB=d.fgz==="b"?0.786:0.667;
        if(d.fgz!=="0"&&LV.some(l=>l.v===gA)&&LV.some(l=>l.v===gB)){ctx.fillStyle=ra(c,.13);const za=Y(lv(gA)),zb=Y(lv(gB));ctx.fillRect(xa,Math.min(za,zb),xb-xa,Math.abs(zb-za))}
        if(d.ftl!==false)ln(X(p[0].t),Y(p[0].p),X(p[1].t),Y(p[1].p),ra(c,.5),1,[3,3]);
        LV.forEach(l=>{const x=l.v,y=Y(lv(x)),cc=l.c||(x===0||x===1?th.txt:c),t=`${nf(x*100,1).replace(",0","")} %`+(d.fpx!==false?` (${fmt(lv(x))})`:"");ln(xa,y,xb,y,cc,1,ds);if(eR)tx(t,pw-6,y-8,cc,"right");else tx(t,xb+4,y,cc)});break}
      case"pos":{const x1=X(p[0].t),x2=X(d.t2),xa=Math.min(x1,x2),xw=Math.abs(x2-x1),e=p[0].p,ye=Y(e),yt=Y(d.tp),ys=Y(d.sl),lg=d.tp>e;
        const cT=d.cTp||"#3ccf8a",cS=d.cSl||"#ff6b5e",qty=d.amt>0?d.amt*(+d.lev||1)/e:0;
        ctx.fillStyle=ra(cT,.18);ctx.fillRect(xa,Math.min(ye,yt),xw,Math.abs(yt-ye));ctx.fillStyle=ra(cS,.18);ctx.fillRect(xa,Math.min(ye,ys),xw,Math.abs(ys-ye));
        ln(xa,ye,xa+xw,ye,th.fg,1.5);const tp=(d.tp/e-1)*100,sl=(d.sl/e-1)*100,crv=Math.abs(d.tp-e)/Math.abs(e-d.sl||1);
        // Beschriftung: Ziel und Stop außen an der Box, Einstieg rechts neben der Linie – mit Mindestabstand, damit sich bei flacher Box nichts überdeckt
        const sg=lg?-1:1,yT=lg?Math.min(yt-9,ye-15):Math.max(yt+9,ye+15),yS=lg?Math.max(ys+9,ye+15):Math.min(ys-9,ye-15);
        tx(`${lg?"Long":"Short"} · Ziel ${fmt(d.tp)} (${tp>=0?"+":""}${nf(tp,2)} %)${d.crvIn===false?` · CRV ${nf(crv,2)}`:""}${qty?` · Gewinn +${fmt(Math.abs(d.tp-e)*qty)}`:""}`,xa+4,yT,cT,null,1);
        tx(`Stop ${fmt(d.sl)} (${sl>=0?"+":""}${nf(sl,2)} %)${qty?` · Verlust −${fmt(Math.abs(e-d.sl)*qty)}`:""}`,xa+4,yS,cS,null,1);tx(`Einstieg ${fmt(e)}${qty?` · ${d.lev>1?d.lev+"x · ":""}Einsatz ${fmt(+d.amt)}`:""}`,xa+xw+6,ye,th.fg);
        // CRV groß in der Box, am Ziel-Rand (Größe und Lage einstellbar)
        if(d.crvIn!==false&&xw>20){const fs=Math.max(8,Math.min(40,+d.crvSz||14)),al=d.crvX==="m"?"center":d.crvX==="r"?"right":"left",xx=al==="center"?xa+xw/2:al==="right"?xa+xw-6:xa+6,yy=lg?yt+fs*.8+4:yt-fs*.8-4;
          ctx.save();ctx.font=`700 ${fs}px "JetBrains Mono",monospace`;ctx.textAlign=al;ctx.textBaseline="middle";const ct=`CRV ${nf(crv,2)}`,tw=ctx.measureText(ct).width,bx=al==="center"?xx-tw/2:al==="right"?xx-tw:xx;ctx.fillStyle=ra(th.bg,.75);ctx.fillRect(bx-4,yy-fs*.65,tw+8,fs*1.3);ctx.fillStyle=cT;ctx.fillText(ct,xx,yy);ctx.restore()}
        // Stop-Abstand im Gewinn: 1R, 2R … (gleicher Abstand wie der Stop) – zeigt, wann Break-Even oder Teilgewinn sinnvoll ist
        {const r1=Math.abs(e-d.sl),tpD=Math.abs(d.tp-e),mx=d.rl==null?Math.min(10,Math.floor(tpD/r1+1e-9)):+d.rl;if(r1>0&&mx>0)for(let m=1;m<=mx;m++){const pr=e+(lg?1:-1)*m*r1;if(d.rl==null&&m*r1>tpD+1e-12)break;const yy=Y(pr);
          ln(xa,yy,xa+xw,yy,ra(cT,m===1?.95:.6),1,[4,3]);const pc=(pr/e-1)*100;{const rL=d.crvIn!==false&&d.crvX==="r";tx(`${m}R ${pc>=0?"+":""}${nf(pc,2)} %${m===1?" · Break-Even":""}`,rL?xa+4:xa+xw-4,yy-7,ra(cT,m===1?1:.8),rL?"left":"right")}}}
        {const R=posRef(d,k,tf,Y);if(R){const xr=X(R.q.t),yr=R.y,cc=lg?cT:cS,s=6;ln(xr,yr,xa,ye,ra(cc,.55),1,[2,3]);ctx.fillStyle=cc;ctx.beginPath();if(lg){ctx.moveTo(xr,yr-s);ctx.lineTo(xr-s,yr+s);ctx.lineTo(xr+s,yr+s)}else{ctx.moveTo(xr,yr+s);ctx.lineTo(xr-s,yr-s);ctx.lineTo(xr+s,yr-s)}ctx.closePath();ctx.fill();
          tx(tlab(R.q.t,tf,true),xr,lg?yr+s+9:yr-s-9,cc,"center")}}break}
      case"measure":{if(p.length<2)break;const x1=X(p[0].t),x2=X(p[1].t),y1=Y(p[0].p),y2=Y(p[1].p),up=p[1].p>=p[0].p,col=up?"#5b9bff":"#ff6b5e",xa=Math.min(x1,x2),xb=Math.max(x1,x2),ya=Math.min(y1,y2),yb=Math.max(y1,y2),mx=(x1+x2)/2,my=(y1+y2)/2;
        ctx.fillStyle=ra(col,.14);ctx.fillRect(xa,ya,xb-xa,yb-ya);
        // Pfeile wie in TradingView: senkrecht = Preisänderung, waagerecht = Zeit
        const arr=(ax,ay,bx,by)=>{ln(ax,ay,bx,by,col,1.5);const a=Math.atan2(by-ay,bx-ax);if(Math.hypot(bx-ax,by-ay)<10)return;ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx-8*Math.cos(a-.5),by-8*Math.sin(a-.5));ctx.lineTo(bx-8*Math.cos(a+.5),by-8*Math.sin(a+.5));ctx.closePath();ctx.fill()};
        arr(mx,y1,mx,y2);arr(x1,my,x2,my);
        // Werte: Preis und Prozent, Kerzen und Dauer, Volumen; dazu Hoch/Tief im Bereich und Ø je Kerze
        const pc=(p[1].p/p[0].p-1)*100,ia=tIdx(k,p[0].t,tf),ib=tIdx(k,p[1].t,tf),bars=Math.round(ib-ia),ms=Math.abs(p[1].t-p[0].t),dd=Math.floor(ms/864e5),hh=Math.floor(ms%864e5/36e5),mm=Math.round(ms%36e5/6e4);
        let vol=0,hi=-Infinity,lo=Infinity,n0=Math.max(0,Math.ceil(Math.min(ia,ib))),n1=Math.min(k.length-1,Math.floor(Math.max(ia,ib)));for(let i=n0;i<=n1;i++){vol+=+k[i].v||0;if(k[i].h>hi)hi=k[i].h;if(k[i].l<lo)lo=k[i].l}
        const fv=v=>v>=1e9?nf(v/1e9,2)+" Mrd":v>=1e6?nf(v/1e6,1)+" Mio":v>=1e3?nf(v/1e3,1)+" Tsd":nf(v,0);
        const L1=`${fmt(p[1].p-p[0].p)} (${pc>=0?"+":""}${nf(pc,2)} %)`,L2=`${Math.abs(bars)} Kerzen, ${[dd?dd+" T":"",hh?hh+" Std":"",!dd&&mm?mm+" Min":""].filter(Boolean).join(" ")||"0 Min"}`,lines=[L1,L2];
        if(vol>0)lines.push("Vol "+fv(vol));
        if(!d.lite&&n1>=n0){lines.push(`Hoch ${fmt(hi)} · Tief ${fmt(lo)}`);if(Math.abs(bars)>0)lines.push(`Ø ${pc/Math.abs(bars)>=0?"+":""}${nf(pc/Math.abs(bars),3)} % je Kerze`)}
        ctx.font='700 11px "JetBrains Mono",monospace';const tw=Math.max(...lines.map(t=>ctx.measureText(t).width)),bw=tw+16,lh=15,bh=lines.length*lh+8;
        // Kasten mit Abstand über (steigend) bzw. unter (fallend) der Box; verschiebbar wie alle Info-Kästchen
        let ly=up?ya-bh-10:yb+10;if(ly<2)ly=yb+10;if(ly+bh>L.mainH-2)ly=Math.max(2,ya-bh-10);const B=box(d,mx-bw/2,ly,bw,bh);
        ctx.fillStyle=col;if(ctx.roundRect){ctx.beginPath();ctx.roundRect(B.x,B.y,bw,bh,5);ctx.fill()}else ctx.fillRect(B.x,B.y,bw,bh);
        lines.forEach((t,i)=>{ctx.font=`${i?"600":"700"} 11px "JetBrains Mono",monospace`;ctx.fillStyle="#fff";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(t,B.x+bw/2,B.y+4+lh*i+lh/2)});ctx.textAlign="left";break}
      case"chan":{if(p.length<2)break;const x1=X(p[0].t),x2=X(p[1].t),y1=Y(p[0].p),y2=Y(p[1].p),o=Y(p[0].p+(d.off||0))-y1;
        ctx.fillStyle=ra(d.fill||c,(d.fop!=null?+d.fop:8)/100);ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineTo(x2,y2+o);ctx.lineTo(x1,y1+o);ctx.closePath();ctx.fill();
        ln(x1,y1,x2,y2,c,w,ds);ln(x1,y1+o,x2,y2+o,c,w,ds);ln(x1,y1+o/2,x2,y2+o/2,ra(c,.5),1,[4,4]);break}}
    if(d.lock&&sel===d.id){ctx.font="12px system-ui";ctx.textAlign="left";ctx.fillStyle=c;ctx.fillText("🔒",X(p[0].t)+6,Y(p[0].p)-12)}
    if(sel===d.id&&!d.lock){dwHandles(d,L,k,tf).forEach(h=>{ctx.fillStyle=th.bg;ctx.strokeStyle=c;ctx.lineWidth=2;ctx.setLineDash([]);ctx.beginPath();{const r=COARSE?9:5.5;if(h.s)ctx.rect(h.x-r,h.y-r,2*r,2*r);else ctx.arc(h.x,h.y,r,0,7)}ctx.fill();ctx.stroke()})}});
  if(zeit!==false&&k.length)zeiten(ctx,L,k,tf,list,sel,th,X,Y);
  ctx.restore()}
// Zeit-Schildchen an den Ansatzpunkten: bis 2 Punkte alle, bei mehr der erste und der letzte (gewählt: alle bis 7). Ein kleiner Punkt zeigt die genaue Stelle.
// Ist der Ansatz links aus dem Bild gelaufen, die Linie aber noch zu sehen, steht die Zeit mit „◂“ am linken Rand. Schildchen weichen einander aus.
function zeiten(ctx,L,k,tf,list,sel,th,X,Y){const pw=L.pw,bel=[],q0=[];ctx.setLineDash([]);
  list.forEach(d=>{const p=d.pts;if(!p||!p.length||d.zeit===false||OHNEZ.has(d.type))return;const an=sel===d.id,c=d.col||"#f0a33a",dt=d.tf===undefined?tf:d.tf;
    let ix=d.type==="pos"?(d.ref!=null?[]:[0]):d.type==="brush"||d.type==="hlt"?[0]:p.length<=2||(an&&p.length<=7)?p.map((_,i)=>i):[0,p.length-1];
    const T=new Set();ix.forEach(i=>{const q=p[i];if(!q||(T.has(q.t)&&p.length>1))return;T.add(q.t);let x=X(q.t),y=Y(q.p),rand=false;
      if(x<-2){if(i)return;let yy=null;if(d.type==="hl"||d.type==="ray"||d.type==="xl")yy=y;else if((d.type==="tl"||d.type==="ray2")&&p[1]){const x2=X(p[1].t),y2=Y(p[1].p);if(x2>0||d.extR)yy=y+(y2-y)*(0-x)/((x2-x)||1)}if(yy==null)return;x=0;y=yy;rand=true}
      if(x>pw+2||y<-4||y>L.mainH+4)return;const nb=[p[i-1],p[i+1]].filter(Boolean),oben=nb.length&&d.type!=="brush"&&d.type!=="hlt"?nb.every(o=>q.p>=o.p):false;q0.push({t:(rand?"◂ ":"")+zeitTxt(q.t,k,dt)+(dt?" · "+tfTxt(dt):""),x,y,oben,rand,c,an,bu:BUCHST.has(d.type)&&!d.nolab})})});
  ctx.font='600 9.5px "JetBrains Mono",ui-monospace,monospace';ctx.textAlign="left";ctx.textBaseline="middle";const h=12;
  q0.sort((a,b)=>(b.an?1:0)-(a.an?1:0)).forEach(z=>{const w=ctx.measureText(z.t).width+6,ab=z.an?(z.bu?46:34):z.rand?9:z.bu?28:12,x=Math.max(2,Math.min(pw-w-2,z.rand?2:z.x-w/2));let y=null;
    for(const s of z.oben?[-1,1]:[1,-1]){for(let r=0;r<4&&y==null;r++){const yy=z.y+s*(ab+r*(h+1));if(yy<h/2+1||yy>L.mainH-h/2-1)break;if(!bel.some(b=>x<b.x+b.w&&x+w>b.x&&Math.abs(yy-b.y)<h))y=yy}if(y!=null)break}
    if(y==null)return;bel.push({x,y,w});if(!z.rand&&!z.an){ctx.fillStyle=z.c;ctx.beginPath();ctx.arc(z.x,z.y,2.6,0,7);ctx.fill()}
    ctx.globalAlpha=.82;ctx.fillStyle=th.bg;ctx.fillRect(x,y-h/2,w,h);ctx.globalAlpha=1;ctx.fillStyle=z.c;ctx.fillText(z.t,x+3,y+.5)})}

return{coarse:COARSE,addTf:(k,ms,base)=>{TFMS[k]=ms;PIV[k]=PIV[base]||10},heatPal:t=>{PALTV=!!t},dfLevels,DEF,PIV,THEME,withDefaults,compute,draw,summary,fmt,tlab,vprofile,rkCol,heatCol,heatTxt,tIdx,idxT,zeitTxt,tfTxt,drawDrawings,dwHandles,dwHit,LBOX,DFIB,FIBX};
})();
if(typeof module!=="undefined")module.exports=CC;
