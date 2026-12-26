import mongoose from 'mongoose'

export const severities = ['Low', 'Medium', 'High']
export const statuses = ['Open', 'Investigating', 'Resolved']

function isResolved() {
  return this.status === 'Resolved'
}

const incidentSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, immutable: true,
  },
  componentId: {
    type: mongoose.Schema.Types.ObjectId, ref: 'Component', required: true, immutable: true,
  },
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: '' },
  severity: { type: String, required: true, trim: true, enum: severities },
  status: { type: String, required: true, trim: true, enum: statuses, default: 'Open' },
  rootCause: { type: String, trim: true, required: isResolved, default: '' },
  fix: { type: String, trim: true, required: isResolved, default: '' },
  preventionCheck: { type: String, trim: true, required: isResolved, default: '' },
  resolvedAt: { type: Date, required: isResolved, default: null },
}, { timestamps: true, versionKey: false })

incidentSchema.index({ projectId: 1, componentId: 1 })

export default mongoose.model('Incident', incidentSchema)
