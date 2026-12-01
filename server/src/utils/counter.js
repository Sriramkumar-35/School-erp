import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 }
});

export const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema);

/**
 * Generates an atomic sequential identifier like STU-2026-0001 or TCH-2026-0001.
 * @param {string} prefix e.g. 'STU' or 'TCH'
 * @param {string} keyPrefix e.g. 'studentId' or 'teacherId'
 * @returns {Promise<string>}
 */
export const generateSequenceId = async (prefix, keyPrefix) => {
  const year = new Date().getFullYear();
  const counterId = `${keyPrefix}_${year}`;

  const counter = await Counter.findByIdAndUpdate(
    counterId,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );

  const sequenceNumber = String(counter.seq).padStart(4, '0');
  return `${prefix}-${year}-${sequenceNumber}`;
};

export default Counter;
