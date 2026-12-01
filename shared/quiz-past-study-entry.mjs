// Reviewed 115-material releases. This is navigation metadata, never media authority.
const releases = new Map([
 ['zhongzheng-113-1-g9-exam2-social', 'cf67c5c7-029c-4c83-9055-4947d5040178'],
 ['zhongzheng-114-1-g9-exam2-social', 'c04c3b2f-552d-442c-ae06-f33274cf8c0e'],
 ['zhongzheng-113-1-g9-exam3-chinese', '0d47c289-bc05-5cd5-b09f-5a55efd38dc6'],
 ['zhongzheng-114-1-g9-exam3-chinese', '44ad8190-d791-555d-8a2e-4fa6f169ee57'],
 ['zhongzheng-113-1-g9-exam3-english', 'ae5651ce-e3c1-58ca-b813-3bace479da3c'],
 ['zhongzheng-114-1-g9-exam3-english', 'b4ca8459-72ad-543e-bed0-c9a5ce9945e5'],
 ['zhongzheng-113-1-g9-exam3-math', 'd1b37261-a335-53cb-af06-8f3edf19c7fd'],
 ['zhongzheng-114-1-g9-exam3-math', '78df4161-9305-5299-852e-569447a36374'],
 ['zhongzheng-113-1-g9-exam3-science', '721dc89b-c23b-5398-abe4-5b5543d5c33e'],
 ['zhongzheng-114-1-g9-exam3-science', 'bffe9b93-7262-5197-9208-aec490e48e64'],
 ['zhongzheng-113-1-g9-exam3-social', '3cce4901-8f18-51cb-8042-de0fd0af3c3d'],
 ['zhongzheng-114-1-g9-exam3-social', '1756adf8-a184-52fb-9541-750c884da669'],
]);
const readableGroups = new Map([
 ['zhongzheng-113-1-g9-exam3-chinese', new Set('q01 q02 q03 q04 q05 q06 q11 q20 q26 q35 q36'.split(' '))],
 ['zhongzheng-114-1-g9-exam3-chinese', new Set('q02 q06 q11 q13 q18 q20 q23'.split(' '))],
 ['zhongzheng-113-1-g9-exam3-english', new Set('q01 q02 q03 q04 q05 q06 q07 q08 q10 q11 q12 q13 q14 q15 q16 q17 q18 q19 q20 q21 q22 q23 q24 q25 q26 q27 q28 q29 q30 q31 q32 q33 q34 q35 q36 q37 q38 q39 q40 q41 q42 q43 q44 q45 q46 q47 q48 q49 q51 q52 q56 q57 q58'.split(' '))],
 ['zhongzheng-114-1-g9-exam3-english', new Set('q01 q02 q03 q04 q05 q06 q07 q08 q09 q10 q11 q12 q13 q14 q15 q16 q17 q18 q19 q20 q24 q25 q26 q28 q29 q30 q31 q32 q33 q34 q35 q36 q37 q38 q39 q40 q46 q49 q52'.split(' '))],
 ['zhongzheng-113-1-g9-exam3-math', new Set('q01 q02 q03 q04 q05 q06 q07 q08 q09 q10 q11 q12 q13 q14 q15 q16 q17 q18 q19 q20 q21 q22 q23 q24 q25 q26 q27 q28'.split(' '))],
 ['zhongzheng-114-1-g9-exam3-math', new Set('q01 q02 q03 q04 q05 q06 q07 q08 q09 q10 q11 q12 q13 q14 q15 q16 q17 q18 q19 q20 q21 q22 q23 q24 q25 q26 q27 q28 q29 q30'.split(' '))],
 ['zhongzheng-113-1-g9-exam3-science', new Set('q01 q02 q03 q04 q05 q06 q07 q08 q09 q10 q11 q12 q13 q14 q15 q16 q17 q18 q19 q20 q21 q22 q23 q24 q25 q26 q27 q28 q29 q30 q31 q32 q33 q34'.split(' '))],
 ['zhongzheng-114-1-g9-exam3-science', new Set('q01 q02 q03 q04 q05 q06 q07 q08 q09 q10 q11 q12 q13 q14 q15 q16 q17 q18 q19 q20 q21 q22 q23 q24 q25 q26 q27 q28 q29 q30 q31 q32 q33 q34 q35 q36 q37 q38 q39 q40'.split(' '))],
 ['zhongzheng-113-1-g9-exam3-social', new Set('q01 q02 q03 q04 q05 q06 q07 q08 q09 q10 q11 q13 q14 q15 q16 q17 q18 q19 q20 q21 q22 q23 q25 q26 q27 q28 q29 q30 q31 q32 q34 q35 q36 q37 q38 q39 q40 q41 q42 q43 q44 q45 q46 q47 q48 q49 q50'.split(' '))],
 ['zhongzheng-114-1-g9-exam3-social', new Set('q01 q02 q03 q04 q05 q06 q07 q08 q09 q10 q11 q12 q13 q14 q15 q16 q17 q18 q19 q20 q21 q22 q23 q24 q25 q26 q27 q28 q29 q34 q35 q36 q37 q38 q39 q40 q41 q42 q43 q44 q45 q46 q47 q48 q49 q50'.split(' '))],
]);
const hasReading = (paper, group) => !readableGroups.has(paper) || readableGroups.get(paper).has(group);
const validGroup = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(value);
export const pastStudyEntryError = '這個教材連結的試卷版本已變更或無法確認，請返回考前練功坊選擇試卷；原小隊與作答仍保留。';

export function partnerPastStudyHref(room, question) {
 const paper = room?.paperInfo?.past?.sourcePaper;
 const version = room?.paperInfo?.sourceVersion;
 const group = question?.past?.group;
 if (room?.paperInfo?.grade !== 9 || !releases.has(paper) || releases.get(paper) !== version || !validGroup(group) || !hasReading(paper, group)) return null;
 const params = new URLSearchParams({paper, study_version:version, study_group:group});
 return '/grade9/115-1/past-exam.html?' + params;
}

export function readPastStudyEntry(href, paperId) {
 const url = new URL(href);
 const p = url.searchParams;
 if (!p.has('study_version') && !p.has('study_group')) return null;
 if (url.pathname !== '/grade9/115-1/past-exam.html' ||
     ['paper','study_version','study_group'].some(key => p.getAll(key).length !== 1) ||
     p.get('paper') !== paperId || !releases.has(paperId) ||
     releases.get(paperId) !== p.get('study_version') || !validGroup(p.get('study_group')) || !hasReading(paperId, p.get('study_group'))) {
  throw Error(pastStudyEntryError);
 }
 return {paperId, version:p.get('study_version'), groupId:p.get('study_group')};
}

export function assertPastStudySource(entry, catalog) {
 if (!entry) return;
 const paper = catalog?.papers?.find(p => p.id === entry.paperId);
 if (!paper || paper.grade !== 9 || paper.enabled === false || paper.version !== entry.version) throw Error(pastStudyEntryError);
}

export function assertPastStudySnapshot(entry, snapshot) {
 if (!entry) return;
 if (snapshot?.version !== entry.version || !snapshot.groups?.some(g => g.id === entry.groupId)) throw Error(pastStudyEntryError);
}
