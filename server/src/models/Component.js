import mongoose from 'mongoose'

export const componentTypes = ['Frontend', 'Backend', 'Database', 'Integration', 'Other']
export const criticalities = ['Low', 'Medium', 'High']

const componentSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, immutable: true, index: true,
  },
  name: { type: String, required: true, trim: true },
  type: { type: String, required: true, trim: true, enum: componentTypes },
  criticality: { type: String, required: true, trim: true, enum: criticalities },
  description: { type: String, trim: true, default: '' },
}, { timestamps: true, versionKey: false })

export default mongoose.model('Component', componentSchema)
