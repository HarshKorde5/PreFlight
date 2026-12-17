import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Project name is required"],
      trim: true,
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    repositoryUrl: {
      type: String,
      trim: true,
      validate: {
        validator: function (value) {
          if (!value) return true;

          try {
            const url = new URL(value);

            return ["http:", "https:"].includes(url.protocol);
          } catch {
            return false;
          }
        },
        message: "Repository URL must be a valid HTTP or HTTPS URL",
      },
    },
  },
  {
    timestamps: true,
    collection: "projects",
  }
);

const Project = mongoose.model("Project", projectSchema);

export default Project;