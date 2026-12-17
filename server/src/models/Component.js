import mongoose from "mongoose";

const componentSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: [true, "Project ID is required"],
    },

    name: {
      type: String,
      required: [true, "Component name is required"],
      trim: true,
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    type: {
      type: String,
      enum: ["module", "service", "database", "integration"],
      required: [true, "Component type is required"],
    },

    ownerTeam: {
      type: String,
      required: [true, "Owner team is required"],
      trim: true,
    },

    criticality: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },

    dependsOn: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Component",
      },
    ],
  },
  {
    timestamps: true,
    collection: "components",
  }
);

// Prevent duplicate component names within the same project.
componentSchema.index(
  { projectId: 1, name: 1 },
  { unique: true }
);

const Component = mongoose.model("Component", componentSchema);

export default Component;