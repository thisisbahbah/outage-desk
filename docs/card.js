/* The crew card, 90 by 130 mm, two sides. The same code draws it here and in the print file. */
const CGROUP=[["On the line",["C01","C02","C03","C04","C09"]],["Cable, transformer or fuse",["C05","C06","C07","C08"]],["Nothing to see",["C10","C11"]]];
const cardFront=()=>`<div class="cc"><header><img src="${LOGOSRC}" alt="Sample Power"><b>Crew card</b></header>
<div class="ccd"><b>Danger to life? Phone first.</b>Keep everyone away. Ask the control room to switch off. Treat every wire as live until it is tested dead and earthed.</div>
<h2>Phone the control room twice</h2>
<section><i>1</i><div><h3>When you find the fault, say</h3><p><b>Where.</b> The pole, substation or transformer number. No number? Name the nearest building.</p><p><b>What.</b> One code from the back.</p></div></section>
<section><i>2</i><div><h3>When the job is done, say</h3><p class="ccq">“Work complete. Men and earths clear. Permit returned.”</p></div></section>
<footer><span>Control room number</span><u></u></footer></div>`;
const cardBack=()=>`<div class="cc"><header><b>What caused it?</b><span>Say one code</span></header>
<div class="ccg">${CGROUP.map(([t,l])=>`<div><h3>${t}</h3>${l.map(c=>`<p><b>${c}</b>${CN[c]}</p>`).join("")}</div>`).join("")}</div>
<ul><li><b>Switched a customer back on?</b> Say the time.</li><li><b>Photos</b> go to the Sample Power folder, never to a WhatsApp group.</li><li><b>Not sure?</b> Say so. A guess spoils the record.</li></ul></div>`;
function cardPage(){return`<div class="thead"><div><h1>Crew card</h1><p>Finished artwork, 90 by 130 mm, both sides. The crew phones; the control room writes.</p></div>${window.claude||EMBED?"":b("print","Print the card","pri")}</div>
<div class="cardz"><figure><div class="ccw">${cardFront()}</div><figcaption>Front</figcaption></figure><figure><div class="ccw">${cardBack()}</div><figcaption>Back</figcaption></figure>
<aside class="side noprint"><h2>To print it</h2><ol class="nx"><li><b>Get the wording approved</b><span>Sample Power's safety lead reads both sides first. The “work complete” words must match the permit Sample Power uses.</span></li><li><b>Print</b><span>At a print shop: the file with bleed and cut marks, on 350 gsm card. In the office: the A4 file, four cards a sheet, at 100% size.</span></li><li><b>Write the number</b><span>Permanent marker in the box, then laminate. Leave a clear edge of about 8 mm and punch the cord hole in that edge, not in the card.</span></li></ol><p class="sm">Black on white, so any printer can make it. The logo keeps its own colour.</p></aside></div>`}
