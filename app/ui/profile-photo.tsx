"use client";

import { useRef, useState } from "react";

type ProfilePhotoProps = {
  memberId: string;
  currentImage?: string | null;
};

export default function ProfilePhoto({
  memberId,
  currentImage,
}: ProfilePhotoProps) {
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [preview, setPreview] = useState<string | null>(
    currentImage ?? null
  );

  const [showOptions, setShowOptions] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      event.target.value = "";
      return;
    }

    try {
      setUploading(true);

      const formData = new FormData();

      formData.append("file", file);
      formData.append("memberId", memberId);

      const response = await fetch("/api/upload-profile-photo", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Upload failed.");
      }

      setPreview(data.url);
      setShowOptions(false);

      alert("Profile photo uploaded successfully!");
    } catch (error) {
      console.error(error);

      alert(
        error instanceof Error
          ? error.message
          : "Failed to upload profile photo."
      );
    } finally {
      setUploading(false);
    }

    event.target.value = "";
  }

  return (
    <div className="flex flex-col items-center">
      {/* Profile Photo */}

      <button
        type="button"
        onClick={() => setShowOptions(true)}
        disabled={uploading}
        className="group relative disabled:cursor-not-allowed disabled:opacity-70"
      >
        <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-emerald-100 text-4xl font-bold text-emerald-700 shadow-sm ring-4 ring-white transition group-hover:scale-105">
          {preview ? (
            <img
              src={preview}
              alt="Member profile"
              className="h-full w-full object-cover"
            />
          ) : (
            "👤"
          )}
        </div>

        {/* Camera Icon */}

        <div className="absolute bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-lg text-white shadow-md">
          📷
        </div>
      </button>

      {/* Upload Status / Change Button */}

      {uploading ? (
        <p className="mt-3 text-sm font-semibold text-emerald-600">
          Uploading photo...
        </p>
      ) : (
        <button
          type="button"
          onClick={() => setShowOptions(true)}
          className="mt-3 text-sm font-semibold text-emerald-600 hover:text-emerald-700"
        >
          {preview ? "Change Profile Photo" : "Add Profile Photo"}
        </button>
      )}

      {/* Hidden Gallery Input */}

      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Hidden Camera Input */}

      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="user"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Photo Options Modal */}

      {showOptions && !uploading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5">
              <h3 className="text-lg font-bold text-gray-900">
                Add Profile Photo
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Choose how you want to add the member photo.
              </p>
            </div>

            <div className="space-y-3">
              {/* Camera */}

              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="flex w-full items-center gap-4 rounded-xl border border-gray-200 p-4 text-left transition hover:border-emerald-300 hover:bg-emerald-50"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-xl">
                  📷
                </div>

                <div>
                  <p className="font-semibold text-gray-900">
                    Take Photo
                  </p>

                  <p className="text-xs text-gray-500">
                    Use the device camera
                  </p>
                </div>
              </button>

              {/* Gallery */}

              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="flex w-full items-center gap-4 rounded-xl border border-gray-200 p-4 text-left transition hover:border-blue-300 hover:bg-blue-50"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-xl">
                  🖼️
                </div>

                <div>
                  <p className="font-semibold text-gray-900">
                    Choose from Gallery
                  </p>

                  <p className="text-xs text-gray-500">
                    Select an existing photo
                  </p>
                </div>
              </button>

              {/* Cancel */}

              <button
                type="button"
                onClick={() => setShowOptions(false)}
                className="w-full rounded-xl bg-gray-100 px-4 py-3 font-medium text-gray-700 hover:bg-gray-200"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}