import dotenv from 'dotenv';
dotenv.config();

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Student from '../modules/student/models/Student.js';
import Teacher from '../modules/teachers/models/Teacher.js';
import AcademicYear from '../modules/academics/models/AcademicYear.js';
import Class from '../modules/academics/models/Class.js';
import Section from '../modules/academics/models/Section.js';
import Subject from '../modules/academics/models/Subject.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKUP_DIR = path.join(__dirname, 'backups');

/**
 * Parses class level number from strings like "Grade 10" or "Class 5".
 */
function inferClassLevel(className, fallbackOffset = 100) {
  const match = String(className).match(/\d+/);
  if (match) return parseInt(match[0], 10);
  return fallbackOffset;
}

/**
 * Parses strings like "Grade 10 - A" into { className: "Grade 10", sectionName: "A" }.
 */
function parseClassSectionString(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return null;
  const parts = trimmed.split(/\s*-\s*/);
  if (parts.length >= 2) {
    const sectionName = parts.pop().trim().toUpperCase();
    const className = parts.join(' - ').trim();
    if (className && sectionName) return { className, sectionName };
  }
  return null;
}

/**
 * Builds start/end dates from strings like "2026-2027".
 */
function inferYearDates(yearName) {
  const match = String(yearName).match(/^(\d{4})\s*-\s*(\d{4})$/);
  if (match) {
    return {
      startDate: new Date(`${match[1]}-04-01T00:00:00.000Z`),
      endDate: new Date(`${match[2]}-03-31T23:59:59.999Z`)
    };
  }
  const nowYear = new Date().getFullYear();
  return {
    startDate: new Date(`${nowYear}-04-01T00:00:00.000Z`),
    endDate: new Date(`${nowYear + 1}-03-31T23:59:59.999Z`)
  };
}

/**
 * Generates a unique subject code from a subject name.
 */
function generateSubjectCode(name, existingCodes) {
  const prefix =
    name
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 4) || 'SUBJ';
  let idx = 1;
  while (existingCodes.has(`${prefix}-${String(idx).padStart(3, '0')}`)) {
    idx++;
  }
  const code = `${prefix}-${String(idx).padStart(3, '0')}`;
  existingCodes.add(code);
  return code;
}

async function runDryRunOrExecute(execute = false) {
  await connectDB();
  console.log(`\n=== Academic Refs Migration (${execute ? 'EXECUTE' : 'DRY-RUN'}) ===`);

  const [students, teachers, existingYears, existingClasses, existingSections, existingSubjects] =
    await Promise.all([
      Student.find({}).lean(),
      Teacher.find({}).lean(),
      AcademicYear.find({}).lean(),
      Class.find({}).lean(),
      Section.find({}).populate('class', 'name').populate('academicYear', 'name').lean(),
      Subject.find({}).lean()
    ]);

  console.log(`Found ${students.length} student(s) and ${teachers.length} teacher(s).`);

  // Maps for lookups
  const yearByName = new Map(existingYears.map((y) => [y.name.trim(), y]));
  const classByName = new Map(existingClasses.map((c) => [c.name.trim().toLowerCase(), c]));
  const usedLevels = new Set(existingClasses.map((c) => c.level));
  const subjectByName = new Map(existingSubjects.map((s) => [s.name.trim().toLowerCase(), s]));
  const usedCodes = new Set(existingSubjects.map((s) => s.code.trim().toUpperCase()));
  const sectionByKey = new Map(
    existingSections.map((s) => [
      `${s.class?.name?.trim().toLowerCase()}|${s.academicYear?.name?.trim()}|${s.name.trim().toUpperCase()}`,
      s
    ])
  );

  // Discover missing AcademicYears, Classes, Sections, Subjects
  const yearNamesToCreate = new Set();
  const classNamesToCreate = new Set();
  const sectionTriplesToCreate = new Map(); // key -> { className, yearName, sectionName, classTeacherId }
  const subjectNamesToCreate = new Set();

  for (const st of students) {
    const yName = st.academicYear?.trim();
    const cName = st.grade?.trim();
    const sName = st.section?.trim().toUpperCase();

    if (yName && !yearByName.has(yName)) yearNamesToCreate.add(yName);
    if (cName && !classByName.has(cName.toLowerCase())) classNamesToCreate.add(cName);
    if (yName && cName && sName) {
      const key = `${cName.toLowerCase()}|${yName}|${sName}`;
      if (!sectionByKey.has(key) && !sectionTriplesToCreate.has(key)) {
        sectionTriplesToCreate.set(key, { className: cName, yearName: yName, sectionName: sName, classTeacherId: null });
      }
    }
  }

  // Fallback academic year name for teacher placeholder strings if no student year exists
  const defaultYearName =
    existingYears.find((y) => y.isCurrent)?.name ||
    existingYears[0]?.name ||
    Array.from(yearNamesToCreate)[0] ||
    '2026-2027';

  if (teachers.length > 0 && !yearByName.has(defaultYearName) && !yearNamesToCreate.has(defaultYearName)) {
    yearNamesToCreate.add(defaultYearName);
  }

  for (const t of teachers) {
    for (const sub of t.subjects || []) {
      const trimmed = sub.trim();
      if (trimmed && !subjectByName.has(trimmed.toLowerCase())) {
        subjectNamesToCreate.add(trimmed);
      }
    }

    const parsedHome = parseClassSectionString(t.classTeacherOf);
    if (parsedHome) {
      if (!classByName.has(parsedHome.className.toLowerCase())) {
        classNamesToCreate.add(parsedHome.className);
      }
      const key = `${parsedHome.className.toLowerCase()}|${defaultYearName}|${parsedHome.sectionName}`;
      if (!sectionByKey.has(key)) {
        const existingTriple = sectionTriplesToCreate.get(key);
        sectionTriplesToCreate.set(key, {
          className: parsedHome.className,
          yearName: defaultYearName,
          sectionName: parsedHome.sectionName,
          classTeacherId: existingTriple?.classTeacherId || t._id
        });
      }
    }

    for (const clsStr of t.assignedClasses || []) {
      const parsed = parseClassSectionString(clsStr);
      if (parsed) {
        if (!classByName.has(parsed.className.toLowerCase())) {
          classNamesToCreate.add(parsed.className);
        }
        const key = `${parsed.className.toLowerCase()}|${defaultYearName}|${parsed.sectionName}`;
        if (!sectionByKey.has(key) && !sectionTriplesToCreate.has(key)) {
          sectionTriplesToCreate.set(key, {
            className: parsed.className,
            yearName: defaultYearName,
            sectionName: parsed.sectionName,
            classTeacherId: null
          });
        }
      }
    }
  }

  console.log('\nPlanned New Reference Records:');
  console.log(`  - AcademicYears to create (${yearNamesToCreate.size}):`, Array.from(yearNamesToCreate));
  console.log(`  - Classes to create (${classNamesToCreate.size}):`, Array.from(classNamesToCreate));
  console.log(
    `  - Sections to create (${sectionTriplesToCreate.size}):`,
    Array.from(sectionTriplesToCreate.values()).map((s) => `${s.className} - ${s.sectionName} (${s.yearName})`)
  );
  console.log(`  - Subjects to create (${subjectNamesToCreate.size}):`, Array.from(subjectNamesToCreate));

  const studentsNeedingRefs = students.filter(
    (s) => !s.academicYearRef || !s.classRef || !s.sectionRef
  );
  const teachersNeedingRefs = teachers.filter(
    (t) =>
      ((t.subjects?.length || 0) > 0 && (t.subjectRefs?.length || 0) === 0) ||
      (t.classTeacherOf && !t.classTeacherSectionRef) ||
      ((t.assignedClasses?.length || 0) > 0 && (t.assignedSectionRefs?.length || 0) === 0)
  );

  console.log(`\nPlanned Backfill Updates (preserving existing strings):`);
  console.log(`  - Students to update: ${studentsNeedingRefs.length}`);
  console.log(`  - Teachers to update: ${teachersNeedingRefs.length}`);

  if (!execute) {
    console.log('\n[DRY-RUN] No database changes were written. Run with --execute to apply migration.');
    await mongoose.connection.close();
    return;
  }

  // EXECUTE MODE
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }

  const backup = {
    timestamp: new Date().toISOString(),
    created: { academicYears: [], classes: [], sections: [], subjects: [] },
    studentsBefore: [],
    teachersBefore: []
  };

  let hasCurrentYear = existingYears.some((y) => y.isCurrent);

  // 1. Create missing AcademicYears
  for (const yName of yearNamesToCreate) {
    const dates = inferYearDates(yName);
    const shouldBeCurrent = !hasCurrentYear && yName === defaultYearName;
    const doc = await AcademicYear.create({
      name: yName,
      startDate: dates.startDate,
      endDate: dates.endDate,
      isCurrent: shouldBeCurrent,
      status: 'active'
    });
    if (shouldBeCurrent) hasCurrentYear = true;
    yearByName.set(yName, doc.toObject());
    backup.created.academicYears.push(String(doc._id));
  }

  // 2. Create missing Classes
  let nextFallbackLevel = 100;
  for (const cName of classNamesToCreate) {
    let level = inferClassLevel(cName, nextFallbackLevel);
    while (usedLevels.has(level)) {
      level = ++nextFallbackLevel;
    }
    usedLevels.add(level);
    const doc = await Class.create({ name: cName, level, status: 'active' });
    classByName.set(cName.toLowerCase(), doc.toObject());
    backup.created.classes.push(String(doc._id));
  }

  // 3. Create missing Sections
  for (const [key, triple] of sectionTriplesToCreate.entries()) {
    const cls = classByName.get(triple.className.toLowerCase());
    const ay = yearByName.get(triple.yearName);
    if (!cls || !ay) continue;

    const doc = await Section.create({
      name: triple.sectionName,
      class: cls._id,
      academicYear: ay._id,
      classTeacher: triple.classTeacherId || null,
      status: 'active'
    });
    sectionByKey.set(key, doc.toObject());
    backup.created.sections.push(String(doc._id));
  }

  // 4. Create missing Subjects
  for (const subName of subjectNamesToCreate) {
    const code = generateSubjectCode(subName, usedCodes);
    const doc = await Subject.create({ name: subName, code, type: 'core', status: 'active' });
    subjectByName.set(subName.toLowerCase(), doc.toObject());
    backup.created.subjects.push(String(doc._id));
  }

  // 5. Backfill Students
  for (const st of studentsNeedingRefs) {
    backup.studentsBefore.push({
      _id: String(st._id),
      academicYearRef: st.academicYearRef || null,
      classRef: st.classRef || null,
      sectionRef: st.sectionRef || null
    });

    const ay = yearByName.get(st.academicYear?.trim());
    const cls = classByName.get(st.grade?.trim().toLowerCase());
    const secKey = `${st.grade?.trim().toLowerCase()}|${st.academicYear?.trim()}|${st.section?.trim().toUpperCase()}`;
    const sec = sectionByKey.get(secKey);

    await Student.findByIdAndUpdate(st._id, {
      academicYearRef: st.academicYearRef || ay?._id || null,
      classRef: st.classRef || cls?._id || null,
      sectionRef: st.sectionRef || sec?._id || null
    });
  }

  // 6. Backfill Teachers
  for (const t of teachersNeedingRefs) {
    backup.teachersBefore.push({
      _id: String(t._id),
      subjectRefs: t.subjectRefs || [],
      classTeacherSectionRef: t.classTeacherSectionRef || null,
      assignedSectionRefs: t.assignedSectionRefs || []
    });

    const subjectRefs = (t.subjects || [])
      .map((s) => subjectByName.get(s.trim().toLowerCase())?._id)
      .filter(Boolean);

    let classTeacherSectionRef = t.classTeacherSectionRef || null;
    if (!classTeacherSectionRef && t.classTeacherOf) {
      const parsed = parseClassSectionString(t.classTeacherOf);
      if (parsed) {
        const key = `${parsed.className.toLowerCase()}|${defaultYearName}|${parsed.sectionName}`;
        classTeacherSectionRef = sectionByKey.get(key)?._id || null;
      }
    }

    const assignedSectionRefs = (t.assignedClasses || [])
      .map((clsStr) => {
        const parsed = parseClassSectionString(clsStr);
        if (!parsed) return null;
        const key = `${parsed.className.toLowerCase()}|${defaultYearName}|${parsed.sectionName}`;
        return sectionByKey.get(key)?._id || null;
      })
      .filter(Boolean);

    await Teacher.findByIdAndUpdate(t._id, {
      subjectRefs: t.subjectRefs?.length ? t.subjectRefs : subjectRefs,
      classTeacherSectionRef,
      assignedSectionRefs: t.assignedSectionRefs?.length ? t.assignedSectionRefs : assignedSectionRefs
    });
  }

  const backupPath = path.join(BACKUP_DIR, `academic-refs-backup-${Date.now()}.json`);
  fs.writeFileSync(backupPath, JSON.stringify(backup, null, 2));

  console.log(`\n[EXECUTE] Migration complete! Backup snapshot written to: ${backupPath}`);
  await mongoose.connection.close();
}

async function runRollback() {
  await connectDB();

  if (!fs.existsSync(BACKUP_DIR)) {
    console.error('[ROLLBACK] No backups directory found.');
    await mongoose.connection.close();
    process.exit(1);
  }

  const files = fs
    .readdirSync(BACKUP_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .reverse();

  if (files.length === 0) {
    console.error('[ROLLBACK] No migration backup snapshots found.');
    await mongoose.connection.close();
    process.exit(1);
  }

  const latestBackup = path.join(BACKUP_DIR, files[0]);
  const backup = JSON.parse(fs.readFileSync(latestBackup, 'utf-8'));
  console.log(`\n[ROLLBACK] Restoring snapshot: ${latestBackup}`);

  for (const s of backup.studentsBefore || []) {
    await Student.findByIdAndUpdate(s._id, {
      academicYearRef: s.academicYearRef,
      classRef: s.classRef,
      sectionRef: s.sectionRef
    });
  }

  for (const t of backup.teachersBefore || []) {
    await Teacher.findByIdAndUpdate(t._id, {
      subjectRefs: t.subjectRefs,
      classTeacherSectionRef: t.classTeacherSectionRef,
      assignedSectionRefs: t.assignedSectionRefs
    });
  }

  if (backup.created?.sections?.length) {
    await Section.deleteMany({ _id: { $in: backup.created.sections } });
  }
  if (backup.created?.classes?.length) {
    await Class.deleteMany({ _id: { $in: backup.created.classes } });
  }
  if (backup.created?.academicYears?.length) {
    await AcademicYear.deleteMany({ _id: { $in: backup.created.academicYears } });
  }
  if (backup.created?.subjects?.length) {
    await Subject.deleteMany({ _id: { $in: backup.created.subjects } });
  }

  console.log('[ROLLBACK] Completed cleanly.');
  await mongoose.connection.close();
}

const args = process.argv.slice(2);
if (args.includes('--rollback')) {
  runRollback().catch((err) => {
    console.error('[ROLLBACK Error]', err);
    process.exit(1);
  });
} else {
  const execute = args.includes('--execute');
  runDryRunOrExecute(execute).catch((err) => {
    console.error('[Migration Error]', err);
    process.exit(1);
  });
}
