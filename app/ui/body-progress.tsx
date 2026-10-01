"use client";

import { useRef, useState } from "react";

type BodyProgressPhoto = {
  id: string;
  photo_url: string;
  photo_date: string | Date;
  week_number: number | null;
  notes: string | null;
};

type BodyProgressProps = {
  memberId: string;
  photos: BodyProgressPhoto[];
};

export default function BodyProgress({
  memberId,
  photos,
}: BodyProgressProps) {
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [showOptions, setShowOptions] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Add photo fields
  const [photoDate, setPhotoDate] = useState(
    new Date().toISOString().split("T")[0]
  );

  const [weekNumber, setWeekNumber] = useState("");
  const [notes, setNotes] = useState("");

  // Edit photo fields
  const [editingPhoto, setEditingPhoto] =
    useState<BodyProgressPhoto | null>(null);

  const [editPhotoDate, setEditPhotoDate] = useState("");
  const [editWeekNumber, setEditWeekNumber] = useState("");
  const [editNotes, setEditNotes] = useState("");

  const [savingEdit, setSavingEdit] = useState(false);

  /*
   * Upload progress photo
   */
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
      formData.append("photoDate", photoDate);

      if (weekNumber) {
        formData.append("weekNumber", weekNumber);
      }

      if (notes) {
        formData.append("notes", notes);
      }

      const response = await fetch(
        "/api/upload-body-progress-photo",
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Upload failed."
        );
      }

      alert("Progress photo uploaded successfully!");

      setShowOptions(false);

      // Reset fields
      setWeekNumber("");
      setNotes("");

      // Reset date to today
      setPhotoDate(
        new Date().toISOString().split("T")[0]
      );

      // Refresh profile page
      window.location.reload();
    } catch (error) {
      console.error(error);

      alert(
        error instanceof Error
          ? error.message
          : "Failed to upload progress photo."
      );
    } finally {
      setUploading(false);
    }

    event.target.value = "";
  }

  /*
   * Open Add Photo modal
   */
  function openPhotoOptions() {
    setShowOptions(true);
  }

  /*
   * Open Edit modal
   */
  function openEditModal(photo: BodyProgressPhoto) {
    setEditingPhoto(photo);

    const dateValue =
      typeof photo.photo_date === "string"
        ? photo.photo_date.slice(0, 10)
        : new Date(photo.photo_date)
            .toISOString()
            .slice(0, 10);

    setEditPhotoDate(dateValue);

    setEditWeekNumber(
      photo.week_number !== null &&
        photo.week_number !== undefined
        ? String(photo.week_number)
        : ""
    );

    setEditNotes(photo.notes ?? "");
  }

  /*
   * Close Edit modal
   */
  function closeEditModal() {
    if (savingEdit) {
      return;
    }

    setEditingPhoto(null);
    setEditPhotoDate("");
    setEditWeekNumber("");
    setEditNotes("");
  }

  /*
   * Save edited photo information
   */
  async function saveEditedPhoto() {
    if (!editingPhoto) {
      return;
    }

    if (!editPhotoDate) {
      alert("Please select a photo date.");
      return;
    }

    try {
      setSavingEdit(true);

      const response = await fetch(
        "/api/update-body-progress-photo",
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            id: editingPhoto.id,
            photoDate: editPhotoDate,
            weekNumber: editWeekNumber,
            notes: editNotes,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Failed to update photo."
        );
      }

      alert(
        "Progress photo details updated successfully."
      );

      closeEditModal();

      // Refresh profile
      window.location.reload();
    } catch (error) {
      console.error(error);

      alert(
        error instanceof Error
          ? error.message
          : "Failed to update progress photo."
      );
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <section className="mt-8 rounded-2xl border border-gray-100 bg-white/80 p-6 shadow-sm backdrop-blur-md">
      {/* =====================================================
          HEADER
      ====================================================== */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-emerald-600">
            Body Transformation
          </p>

          <h2 className="mt-1 text-xl font-bold text-gray-900">
            Weekly Body Progress
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Capture weekly photos to track visual
            progress over time.
          </p>
        </div>

        <button
          type="button"
          onClick={openPhotoOptions}
          disabled={uploading}
          className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          + Add Progress Photo
        </button>
      </div>

      {/* =====================================================
          UPLOADING MESSAGE
      ====================================================== */}

      {uploading && (
        <div className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
          Uploading progress photo...
        </div>
      )}

      {/* =====================================================
          PHOTO GRID
      ====================================================== */}

      {photos.length > 0 ? (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
            >
              {/* Photo */}

              <div className="aspect-[3/4] overflow-hidden bg-gray-100">
                <img
                  src={photo.photo_url}
                  alt="Body progress"
                  className="h-full w-full object-cover transition duration-300 hover:scale-105"
                />
              </div>

              {/* Information */}

              <div className="p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-gray-900">
                    {photo.week_number
                      ? `Week ${photo.week_number}`
                      : "Progress"}
                  </p>

                  <p className="text-xs text-gray-500">
                    {formatPhotoDate(photo.photo_date)}
                  </p>
                </div>

                {photo.notes && (
                  <p className="mt-2 text-xs text-gray-500">
                    {photo.notes}
                  </p>
                )}

                {/* Edit button */}

                <button
                  type="button"
                  onClick={() =>
                    openEditModal(photo)
                  }
                  className="mt-3 w-full rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                >
                  ✏️ Edit Details
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* =================================================
           EMPTY STATE
        ================================================== */

        <div className="mt-6 rounded-2xl border border-dashed border-gray-300 bg-gray-50/70 p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl">
            📸
          </div>

          <h3 className="mt-4 font-semibold text-gray-900">
            No progress photos yet
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            Add the first weekly body-progress photo.
          </p>
        </div>
      )}

      {/* =====================================================
          ADD PROGRESS PHOTO MODAL
      ====================================================== */}

      {showOptions && !uploading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-xl font-bold text-gray-900">
              Add Progress Photo
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              Record this week's body-progress photo.
            </p>

            {/* Photo Date */}

            <div className="mt-5">
              <label
                htmlFor="photo-date"
                className="block text-sm font-semibold text-gray-700"
              >
                Photo Date
              </label>

              <p className="mt-1 text-xs text-gray-500">
                Select the actual date when this
                progress photo was taken.
              </p>

              <input
                id="photo-date"
                type="date"
                value={photoDate}
                onChange={(event) =>
                  setPhotoDate(event.target.value)
                }
                className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            {/* Week Number */}

            <div className="mt-4">
              <label
                htmlFor="week-number"
                className="block text-sm font-medium text-gray-700"
              >
                Week Number
              </label>

              <input
                id="week-number"
                type="number"
                min="1"
                placeholder="Example: 4"
                value={weekNumber}
                onChange={(event) =>
                  setWeekNumber(event.target.value)
                }
                className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            {/* Notes */}

            <div className="mt-4">
              <label
                htmlFor="progress-notes"
                className="block text-sm font-medium text-gray-700"
              >
                Notes
              </label>

              <textarea
                id="progress-notes"
                rows={3}
                placeholder="Optional progress notes..."
                value={notes}
                onChange={(event) =>
                  setNotes(event.target.value)
                }
                className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            {/* Camera */}

            <button
              type="button"
              onClick={() =>
                cameraInputRef.current?.click()
              }
              className="mt-5 flex w-full items-center gap-4 rounded-xl border border-gray-200 p-4 text-left transition hover:border-emerald-300 hover:bg-emerald-50"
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
              onClick={() =>
                galleryInputRef.current?.click()
              }
              className="mt-3 flex w-full items-center gap-4 rounded-xl border border-gray-200 p-4 text-left transition hover:border-blue-300 hover:bg-blue-50"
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
              className="mt-3 w-full rounded-xl bg-gray-100 px-4 py-3 font-medium text-gray-700 hover:bg-gray-200"
            >
              Cancel
            </button>

            {/* Hidden Inputs */}

            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="user"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>
        </div>
      )}

      {/* =====================================================
          EDIT PROGRESS PHOTO MODAL
      ====================================================== */}

      {editingPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            {/* Header */}

            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-emerald-600">
                  Body Transformation
                </p>

                <h3 className="mt-1 text-xl font-bold text-gray-900">
                  Edit Progress Photo
                </h3>
              </div>

              <button
                type="button"
                onClick={closeEditModal}
                disabled={savingEdit}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 disabled:opacity-50"
              >
                ✕
              </button>
            </div>

            {/* Small Preview */}

            <div className="mt-5 flex justify-center">
              <div className="h-32 w-24 overflow-hidden rounded-xl bg-gray-100">
                <img
                  src={editingPhoto.photo_url}
                  alt="Progress photo preview"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            {/* Date */}

            <div className="mt-5">
              <label
                htmlFor="edit-photo-date"
                className="block text-sm font-semibold text-gray-700"
              >
                Photo Date
              </label>

              <p className="mt-1 text-xs text-gray-500">
                Change the date this photo was actually
                taken.
              </p>

              <input
                id="edit-photo-date"
                type="date"
                value={editPhotoDate}
                onChange={(event) =>
                  setEditPhotoDate(event.target.value)
                }
                disabled={savingEdit}
                className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 disabled:bg-gray-100"
              />
            </div>

            {/* Week */}

            <div className="mt-4">
              <label
                htmlFor="edit-week-number"
                className="block text-sm font-medium text-gray-700"
              >
                Week Number
              </label>

              <input
                id="edit-week-number"
                type="number"
                min="1"
                placeholder="Example: 4"
                value={editWeekNumber}
                onChange={(event) =>
                  setEditWeekNumber(event.target.value)
                }
                disabled={savingEdit}
                className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 disabled:bg-gray-100"
              />
            </div>

            {/* Notes */}

            <div className="mt-4">
              <label
                htmlFor="edit-progress-notes"
                className="block text-sm font-medium text-gray-700"
              >
                Notes
              </label>

              <textarea
                id="edit-progress-notes"
                rows={3}
                placeholder="Optional progress notes..."
                value={editNotes}
                onChange={(event) =>
                  setEditNotes(event.target.value)
                }
                disabled={savingEdit}
                className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 disabled:bg-gray-100"
              />
            </div>

            {/* Buttons */}

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={closeEditModal}
                disabled={savingEdit}
                className="flex-1 rounded-xl bg-gray-100 px-4 py-3 font-semibold text-gray-700 transition hover:bg-gray-200 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={saveEditedPhoto}
                disabled={savingEdit}
                className="flex-1 rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {savingEdit
                  ? "Saving..."
                  : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/*
 * Format a PostgreSQL DATE consistently.
 *
 * This avoids browser timezone differences
 * when displaying progress-photo dates.
 */
function formatPhotoDate(date: string | Date) {
  const value =
    typeof date === "string"
      ? date.slice(0, 10)
      : date.toISOString().slice(0, 10);

  const [year, month, day] = value.split("-");

  return `${day}/${month}/${year}`;
}