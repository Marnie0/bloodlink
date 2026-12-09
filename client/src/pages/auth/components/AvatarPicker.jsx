import { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { AVATAR_MAX_MB } from '../signupOptions';

// Optional profile picture. Shows a round preview of the chosen file before signup.
export default function AvatarPicker({ file, onChange, error }) {
  const inputRef = useRef(null);
  const urlRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  // A preview URL points to the file in the browser's memory: free the old one on every change
  function choose(next) {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = next ? URL.createObjectURL(next) : null;
    setPreviewUrl(urlRef.current);
    onChange(next);
  }

  // ...and the last one when the form goes away (after signup, or leaving the page)
  useEffect(() => () => urlRef.current && URL.revokeObjectURL(urlRef.current), []);

  function remove() {
    choose(null);
    inputRef.current.value = ''; // so choosing the same file again still fires onChange
  }

  return (
    <div role="group" aria-labelledby="avatar-label">
      <p id="avatar-label" className="mb-1 text-[0.86rem] font-semibold">
        صورتك الشخصية <span className="text-ink-3 font-normal">(اختياري)</span>
      </p>
      <div
        className={`bg-surface-2 rounded-card flex flex-wrap items-center gap-3 border p-3.5 ${
          error ? 'border-crimson' : 'border-line'
        }`}
      >
        {previewUrl ? (
          <img
            src={previewUrl}
            alt="الصورة المختارة"
            className="size-14 shrink-0 rounded-full object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="border-line bg-surface text-ink-2 grid size-14 shrink-0 place-items-center rounded-full border"
          >
            <Camera className="size-5" />
          </span>
        )}
        <div className="min-w-0 grow basis-48">
          <b className="block">{file ? file.name : 'لم تختر صورة'}</b>
          <p id="avatar-hint" className="text-tiny text-ink-2">
            JPG أو PNG حتى {AVATAR_MAX_MB} ميجابايت. تظهر لك في أعلى الصفحة.
          </p>
        </div>
        <label className="border-line bg-surface text-teal-ink hover:border-ink-3 rounded-field focus-within:ring-teal cursor-pointer border px-3 py-1.5 text-[0.85rem] font-bold focus-within:ring-2">
          {file ? 'تغيير الصورة' : 'اختيار صورة'}
          <input
            ref={inputRef}
            type="file"
            name="avatar"
            accept="image/jpeg,image/png"
            className="sr-only"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'avatar-error' : 'avatar-hint'}
            onChange={(e) => e.target.files[0] && choose(e.target.files[0])} // cancel keeps the current photo
          />
        </label>
        {file && (
          <button
            type="button"
            onClick={remove}
            className="text-crimson-ink text-[0.85rem] font-bold hover:underline"
          >
            إزالة
          </button>
        )}
      </div>
      {error && (
        <p id="avatar-error" className="text-crimson-ink mt-1 text-[0.82rem]">
          {error}
        </p>
      )}
    </div>
  );
}
