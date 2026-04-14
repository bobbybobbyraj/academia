const mongoose = require("mongoose");

const documentSchema = new mongoose.Schema(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      maxlength: 64,
    },
    hash: {
      type: String,
      required: true,
      maxlength: 128,
      index: true,
    },
    filename: {
      type: String,
      required: true,
      maxlength: 255,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    instituteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Institute",
      default: null,
      index: true,
    },
    instituteName: {
      type: String,
      default: null,
      maxlength: 200,
    },
    instituteAbbreviation: {
      type: String,
      default: null,
      maxlength: 32,
    },
  },
  { collection: "documents" }
);

module.exports = mongoose.model("Document", documentSchema);
