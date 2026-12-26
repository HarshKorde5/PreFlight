import mongoose from 'mongoose'

export function isRepositoryUrl(value) {
  if (value === '') return true
  // URL alone also accepts inputs like "https:example.org" and repairs missing slashes.
  return /^https?:\/\/[^/?#]/i.test(value) && !/[\s\\]/.test(value) && URL.canParse(value)
}

const projectSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: '' },
  repositoryUrl: { type: String, trim: true, default: '', validate: isRepositoryUrl },
}, { timestamps: true, versionKey: false })

export default mongoose.model('Project', projectSchema)
