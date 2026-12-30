import test from 'node:test';
import assert from 'node:assert/strict';
import { paintAssignments, combinePaintRosters } from '../../shared/paint-roster.mjs';

const assignments = ['17', '18'].map(week_code => ({
  id: week_code, course_id: 'grade3-115-1', class_code: '*', week_code, state: 'open'
}));
const roster = (assignment, statuses) => ({
  assignment,
  students: statuses.map((status, i) => ({
    class_code: i < 4 ? '301' : '302', seat_no: i % 4 + 1, display_name: '同名',
    email: i + '@example.invalid', user_id: i ? 'student' + i : null, status,
    upload_id: status === 'missing' ? null : assignment.id + '-latest-' + i
  }))
});

test('只計指定學期、全年級、已開放過的兩週作業，排除草稿及同週其他年級', () => {
  const list = [...assignments, { ...assignments[0], course_id: 'grade6-115-1' },
    { ...assignments[1], state: 'draft' }, { ...assignments[1], class_code: '301' }];
  assert.deepEqual(paintAssignments(list.reverse()), assignments);
  assert.throws(() => paintAssignments([...list, assignments[0]]));
  assert.throws(() => paintAssignments([]));
  assert.equal(paintAssignments([{ ...assignments[0], state: 'closed' }, assignments[1]])[0].state, 'closed');
});

test('同名、不同班及尚未登入的學生按名冊配對，重交取最新版本，待評和再努力保留原狀態', () => {
  const a = roster(assignments[0], ['missing', 'submitted', 'missing', 'passed', 'needs_revision']);
  const b = roster(assignments[1], ['missing', 'missing', 'passed', 'submitted', 'needs_revision']);
  b.students.reverse();
  const result = combinePaintRosters([a,b]);
  assert.deepEqual(result.map(s => s.result), ['missing', 'passed', 'passed', 'bonus', 'bonus']);
  assert.equal(result[4].entries[0].status, 'needs_revision');
  assert.equal(result[4].cls, '302');
  assert.equal(result[0].entries[0].user_id, null);
});

test('拒絕缺週、缺列、學生身分衝突與不完整的繳交狀態', () => {
  const a = roster(assignments[0], ['missing', 'passed']);
  const b = roster(assignments[1], ['missing', 'submitted']);
  assert.throws(() => combinePaintRosters([a]));
  for (const change of [{user_id:'other'}, {upload_id:null}, {email:b.students[0].email}, {class_code:'601'}]) {
    const invalid = structuredClone(b);
    Object.assign(invalid.students[1],change);
    assert.throws(() => combinePaintRosters([a,invalid]));
  }
  b.students.pop();
  assert.throws(() => combinePaintRosters([a,b]));
});
