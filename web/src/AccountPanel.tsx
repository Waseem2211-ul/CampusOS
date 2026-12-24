import { useState } from "react";
import { Camera, Check, LogOut, Trash2 } from "lucide-react";
import { Props, Data, roles } from "./model";
import { Logo } from "./ui";
export function display(d: Data) {
  return (
    d.profile.nickname ||
    (d.me.id === "student" ? "Waseem" : d.me.name.split(" ")[0])
  );
}
export function Avatar({
  d,
  photo = d.profile.photo,
}: {
  d: Data;
  photo?: string;
}) {
  return (
    <span className="avatar">
      {photo ? (
        <img src={photo} alt="Profile" />
      ) : (
        d.me.name
          .split(/\s+/)
          .slice(0, 2)
          .map((v) => v[0])
          .join("")
          .toUpperCase()
      )}
    </span>
  );
}
async function avatarFile(file: File) {
  if (
    !["image/jpeg", "image/webp", "image/png"].includes(file.type) ||
    file.size > 5000000
  )
    throw Error("Choose a JPG, PNG or WebP under 5 MB.");
  const bitmap = await createImageBitmap(file);
  const size = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 320;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f5f1ff";
  ctx.fillRect(0, 0, 320, 320);
  ctx.drawImage(
    bitmap,
    (bitmap.width - size) / 2,
    (bitmap.height - size) / 2,
    size,
    size,
    0,
    0,
    320,
    320,
  );
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.86);
}
export default function AccountPanel({
  d,
  c,
  act,
  notify,
  logout,
  close,
}: Props & { logout: () => void; close: () => void }) {
  const [photo, set] = useState(d.profile.photo),
    [busy, wait] = useState(false);
  const [nickname, name] = useState(d.profile.nickname),
    [headline, setHeadline] = useState(d.profile.headline);
  return (
    <div className="stack">
      <div className="idcard">
        <div className="row">
          <Logo />
          <Avatar d={d} photo={photo} />
        </div>
        <h2>{d.me.name}</h2>
        <p>{roles[d.me.role]} · CSE</p>
        {headline && <p>{headline}</p>}
        <small>
          {c.demo ? "DEMO · " : ""}{d.me.email?.match(/^[0-9]{12}$/) ? "Register number " + d.me.email : d.me.email}
        </small>
      </div>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          wait(true);
          const ok = await act(
            "profile",
            { nickname, headline, photo },
            "Profile saved",
          );
          wait(false);
          if (ok) close();
        }}
      >
        <div className="row">
          <label className="secondary uploadPhoto">
            <Camera size={17} /> {photo ? "Replace photo" : "Add photo"}
            <input
              type="file"
              aria-label="Profile photo"
              disabled={busy}
              accept="image/png,image/webp,image/jpeg"
              onChange={async (e) => {
                const f = e.currentTarget.files?.[0];
                e.currentTarget.value = "";
                if (f) {
                  wait(true);
                  try {
                    set(await avatarFile(f));
                  } catch (e) {
                    notify(String(e));
                  } finally {
                    wait(false);
                  }
                }
              }}
            />
          </label>
          {photo && (
            <button type="button" className="link" onClick={() => set("")}>
              <Trash2 size={14} />
              Remove photo
            </button>
          )}
        </div>
        <label>
          Preferred name
          <input
            value={nickname}
            onChange={(e) => name(e.target.value)}
            placeholder="Name for the dashboard greeting"
            maxLength={28}
          />
        </label>
        <label>
          Profile headline
          <input
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            placeholder="CSE · Class of 2028"
            maxLength={90}
          />
        </label>
        <small>
          Saved to this account. Demo roles are shared, so use a sample photo.
        </small>
        <button className="primary" disabled={busy}>
          <Check size={17} />
          Save profile
        </button>
      </form>
      <button className="link" onClick={logout}>
        <LogOut size={15} /> Sign out
      </button>
    </div>
  );
}
