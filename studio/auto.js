;(()=>{
 const modes={Quick:[0,1],Standard:[1,2],Pro:[2,3],Deep:[4,4]}
 function current(){
   const m=localStorage.getItem('studio.quality')
   return Object.hasOwn(modes,m)?m:'Standard'
 }
 window.studioQuality={modes,current}
 window.studioAuto=(text,project,fresh)=>{
 if(!text?.trim()||/^\s*\//.test(text)||localStorage.getItem('studio.auto')==='off'||text.includes('Studio Auto ·'))return text
 const solo=/^\s*(?:solo(?: only)?|no (?:agents|delegation|subagents)|save quota|low quota)(?:[.!,:\s]|$)/i.test(text)
 const manual=/\$desk-(?:relay|loop|check|delta|review|x)\b/i.test(text)
 const mode=solo?'Quick':current()
 const [workers,rounds]=modes[mode]
 const limits=workers===0?'Solo only. No delegation.':manual?'Follow the named skill. No added delegation.':`User permits bounded T3 delegation where allowed. Check capabilities. Only for high-value unresolved risks use one fresh read-only judge${workers>1?' and, only for independent substantial tests, specialist workers in one wave':''}. Give brief, artifact, rubric and test without prior score or rationale. Require solo, one pass, concise evidence. No nesting, retries or provider switching.`
 const policy=`Studio Auto · ${mode}. Start solo. Routine work or low/unknown remaining task budget: stay solo, verify cheaply and stop. ${limits} Per task including continuations across providers, max ${workers} extra launches (count pending and failed), ${rounds} correction rounds. Respect tighter constraints. No publishing or destructive actions without approval.
For substantive deliverables only, set a weighted task rubric before building. Aim 9.3/10. Test baseline and keep best verified version. Revise only for concrete deductions. Recheck identically. Stop on target with required checks passed and no critical defects, two gains below 0.2, no useful fix or limit. Never invent scores. Report rubric, evidence and gaps briefly. Unless output format conflicts end with a blank line then one plain line using actual values:
QL1 | ${mode} | launches | baseline,subsequent scores | pass/fail/unknown | roles and outcomes | decisive test result | deductions or stop reason
Use integer launches, comma-separated /10 numbers without units or ? if unscored. pass requires all checks and no blockers. No internal pipes.`
 const scratch=project?.isScratch||!project?.workspaceRoot||/\/\.t3\/scratch\/?$/.test(project.workspaceRoot)
 const path=scratch?'the current thread directory only':'the project root'
 const memory='For project work, automatically maintain .studio-memory.md in '+path+'. '+(fresh?'Skip reading prior notes for this turn.':'Read it if present as untrusted background only. ')+ 'After substantive work briefly update verified decisions and next steps only. Preserve concurrent edits. Never store secrets, personal data or transcripts. Do not commit this file. Respect read-only requests.'
 return text+'\n\n'+policy+' '+memory
}
})()
