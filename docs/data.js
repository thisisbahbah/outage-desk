/* Sample data. Every outage, time, customer number and figure is invented; none is Sample Power's. */
const FEEDERS=[["ACA", "Acacia", 1300, 1450], ["CDR", "Cedar", 1500, 2300], ["ELM", "Elm", 200, 90], ["FIG", "Fig", 900, 250], ["IRK", "Iroko", 1100, 1200], ["MYR", "Myrtle", 800, 600], ["OAK", "Oak", 650, 180], ["OLV", "Olive", 1400, 1700], ["PLM", "Palm", 1600, 2100], ["PIN", "Pine", 150, 60]].map(([code,name,load,cust])=>({code,name,load,cust}));
const FN=Object.fromEntries(FEEDERS.map(f=>[f.code,f]));
/* wording that depends on whether the names are real; build.py swaps this line for the private copy */
const PK={real:false,note:"Made-up names and figures.",tag:"SAMPLE, MADE-UP FIGURES",foot:"Every name and figure here is made up.",place:"made up"};
/* places a customer can choose: the first ones are used in the story, the rest come from the transformer list in net.js */
const LEAD={CDR:["Cedar Court","Cedar Close","Cedar Rise"],PLM:["Palm Row","Palm Gate"],OLV:["Olive Way","Olive Gardens"],IRK:["Iroko Place"],ACA:["Acacia Drive"],MYR:["Myrtle Walk"],FIG:["Fig Lane"],OAK:["Oak Hill"],ELM:["Elm Yard"],PIN:["Pine End"]};
const DTS=DT.map(([id,name,lon,lat,kva,p])=>({id,name,lon,lat,kva,pub:!!p,fdr:id.slice(0,3)})),DTN=Object.fromEntries(DTS.map(d=>[d.id,d])),DTA=Object.fromEntries(DTS.map(d=>[d.name,d]));
const AREAS=Object.fromEntries(FEEDERS.map(({code})=>[code,LEAD[code].concat(DTS.filter(d=>d.pub&&d.fdr===code&&!LEAD[code].includes(d.name)).map(d=>d.name))]));
const METERS={"04111110001":{fdr:"CDR",area:"Cedar Court"},"04111110002":{fdr:"CDR",area:"Cedar Rise"},"04111110003":{fdr:"PLM",area:"Palm Row"}};
const CAUSES=[["C01","Insulator failure"],["C02","Conductor or jumper"],["C03","Vegetation contact"],["C04","Animal or bird"],["C05","Underground cable fault"],["C06","Transformer fault"],["C07","Fuse operated"],["C08","Overload"],["C09","Third party or vehicle"],["C10","Transient, no damage found"],["C11","Patrolled, cause not found"]];
/* Sample month, January 2027: id, feeder, kind, cause, location, tripped, minutes off, minutes to dispatch, minutes to locate, customers, load kW, repeat location */
const MONTH=[
["FLT-20270104-CDR-01", "CDR", "Feeder", "C01", "CDR-P231", "2027-01-04 10:12", 88, 8.0, 45.0, 1600, 1350, 0],
["FLT-20270105-PLM-01", "PLM", "Feeder", "C10", "PLM-S01", "2027-01-05 02:41", 0, null, null, 2100, 1050, 0],
["FLT-20270106-MYR-01", "MYR", "Planned", "C00", "MYR-S02", "2027-01-06 09:00", 250, null, null, 600, 700, 0],
["FLT-20270107-OLV-01", "OLV", "DT or service", "C07", "OLV-T07", "2027-01-07 14:22", 58, 18.0, 25.0, 85, 120, 0],
["FLT-20270108-FIG-01", "FIG", "Feeder", "C03", "FIG-P045", "2027-01-08 19:55", 130, 15.0, 80.0, 250, 650, 0],
["FLT-20270109-IRK-01", "IRK", "Feeder", "C10", "IRK-S01", "2027-01-09 11:15", 0, null, null, 1200, 1000, 0],
["FLT-20270110-ACA-01", "ACA", "Feeder", "C02", "ACA-P118", "2027-01-10 23:30", 105, 15.0, 55.0, 1450, 850, 0],
["FLT-20270111-IRK-01", "IRK", "System", "C12", "Main station", "2027-01-11 16:20", 28, null, null, 1200, 1100, 0],
["FLT-20270111-PLM-01", "PLM", "System", "C12", "Main station", "2027-01-11 16:20", 35, null, null, 2100, 1600, 0],
["FLT-20270111-ACA-01", "ACA", "System", "C12", "Main station", "2027-01-11 16:20", 42, null, null, 1450, 1300, 0],
["FLT-20270111-OLV-01", "OLV", "System", "C12", "Main station", "2027-01-11 16:20", 45, null, null, 1700, 1400, 0],
["FLT-20270111-CDR-01", "CDR", "System", "C12", "Main station", "2027-01-11 16:20", 50, null, null, 2300, 1500, 0],
["FLT-20270111-MYR-01", "MYR", "System", "C12", "Main station", "2027-01-11 16:20", 55, null, null, 600, 800, 0],
["FLT-20270112-CDR-01", "CDR", "Feeder", "C01", "CDR-P231", "2027-01-12 08:05", 80, 10.0, 35.0, 1600, 1300, 1],
["FLT-20270113-PLM-01", "PLM", "Feeder", "C10", "PLM-S01", "2027-01-13 03:10", 0, null, null, 2100, 1000, 0],
["FLT-20270113-PLM-02", "PLM", "Feeder", "C10", "PLM-S01", "2027-01-13 03:25", 0, null, null, 2100, 1000, 0],
["FLT-20270114-CDR-01", "CDR", "DT or service", "C06", "CDR-T19", "2027-01-14 12:31", 1319, 24.0, 35.0, 140, 210, 0],
["FLT-20270116-OAK-01", "OAK", "Feeder", "C11", "OAK-S01", "2027-01-16 21:10", 15, null, null, 180, 450, 0],
["FLT-20270117-ACA-01", "ACA", "DT or service", "C07", "ACA-T05", "2027-01-17 14:48", 52, 22.0, 15.0, 70, 90, 0],
["FLT-20270118-MYR-01", "MYR", "Planned", "C00", "MYR-S01", "2027-01-18 18:40", 90, null, null, 600, 750, 0],
["FLT-20270118-FIG-01", "FIG", "Planned", "C00", "FIG-S01", "2027-01-18 18:42", 73, null, null, 250, 800, 0],
["FLT-20270119-OLV-01", "OLV", "Feeder", "C09", "OLV-P210", "2027-01-19 10:30", 195, 10.0, 90.0, 1700, 1250, 0],
["FLT-20270120-PIN-01", "PIN", "Feeder", "C05", "PIN-C01", "2027-01-20 05:15", 275, 25.0, 40.0, 60, 120, 0],
["FLT-20270120-CDR-01", "CDR", "Feeder", "C10", "CDR-S01", "2027-01-20 14:05", 0, null, null, 2300, 1400, 0],
["FLT-20270121-IRK-01", "IRK", "DT or service", "C07", "IRK-T03", "2027-01-21 20:15", 60, 30.0, 15.0, 110, 150, 0],
["FLT-20270122-CDR-01", "CDR", "Feeder", "C01", "CDR-P231", "2027-01-22 13:20", 75, 10.0, 25.0, 1600, 1350, 1],
["FLT-20270123-ELM-01", "ELM", "Feeder", "C04", "ELM-T02", "2027-01-23 07:50", 110, 30.0, 45.0, 90, 180, 0],
["FLT-20270125-PLM-01", "PLM", "Planned", "C00", "PLM-S03", "2027-01-25 11:00", 270, null, null, 900, 700, 0],
["FLT-20270126-ACA-01", "ACA", "Feeder", "C10", "ACA-S01", "2027-01-26 01:20", 0, null, null, 1450, 800, 0],
["FLT-20270127-FIG-01", "FIG", "Feeder", "C03", "FIG-P045", "2027-01-27 16:45", 95, 15.0, 50.0, 250, 820, 1],
["FLT-20270128-PLM-01", "PLM", "System", "C12", "Main station", "2027-01-28 19:05", 25, null, null, 2100, 1600, 0],
["FLT-20270128-CDR-01", "CDR", "System", "C12", "Main station", "2027-01-28 19:05", 33, null, null, 2300, 1500, 0],
["FLT-20270128-OLV-01", "OLV", "System", "C12", "Main station", "2027-01-28 19:05", 40, null, null, 1700, 1400, 0],
["FLT-20270129-MYR-01", "MYR", "DT or service", "C07", "MYR-T04", "2027-01-29 09:33", 52, 22.0, 15.0, 60, 100, 0],
["FLT-20270130-OLV-01", "OLV", "Feeder", "C10", "OLV-S01", "2027-01-30 12:10", 0, null, null, 1700, 1300, 0],
["FLT-20270131-CDR-01", "CDR", "Feeder", "", "", "2027-01-31 22:10", 110, 15.0, null, 2300, 1100, 0]
].map(([id,fdr,kind,cause,loc,trip,min,report,locate,cust,kw,repeat])=>({id,fdr,kind,cause,loc,trip,min,report,locate,cust,kw,repeat,kwh:kw*min/60}));

/* the logo, named once so the one-file copy can carry it inside */
const LOGOSRC="img/logo.svg";
