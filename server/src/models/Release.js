import mongoose from 'mongoose'

export const releaseStatuses = ['Pending', 'Ready', 'Successful', 'Failed']

// Each embedded item gets its own ObjectId, so updating a tick never depends on list order.
const checklistItemSchema = new mongoose.Schema({
  description: { type: String, required: true, trim: true, immutable: true },
  completed: { type: Boolean, required: true, default: false },
})

const releaseSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, immutable: true,
  },
  componentId: {
    type: mongoose.Schema.Types.ObjectId, ref: 'Component', required: true, immutable: true,
  },
  version: { type: String, required: true, trim: true, immutable: true },
  changeSummary: { type: String, required: true, trim: true, immutable: true },
  riskLevel: { type: String, required: true, enum: ['Low', 'Medium', 'High'], immutable: true },
  checklist: { type: [checklistItemSchema], required: true },
  status: { type: String, required: true, enum: releaseStatuses, default: 'Pending' },
}, { timestamps: true, versionKey: false })

releaseSchema.index({ projectId: 1, componentId: 1 })

export default mongoose.model('Release', releaseSchema)
