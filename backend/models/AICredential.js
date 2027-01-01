import mongoose from 'mongoose';

const aiCredentialSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    provider: { type: String, enum: ['xai', 'gemini', 'groq'], default: 'gemini' },
    encryptedKey: { type: String, required: true, select: false },
    iv: { type: String, required: true, select: false },
    authTag: { type: String, required: true, select: false },
    keyPrefix: { type: String, required: true },
    keyLast4: { type: String, required: true },
    isValid: { type: Boolean, default: false },
    lastValidatedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

aiCredentialSchema.methods.toMaskedJSON = function toMaskedJSON() {
  return {
    hasKey: true,
    provider: this.provider,
    maskedKey: `${this.keyPrefix}••••••••${this.keyLast4}`,
    isValid: this.isValid,
    lastValidatedAt: this.lastValidatedAt,
    updatedAt: this.updatedAt,
  };
};

export default mongoose.model('AICredential', aiCredentialSchema);
