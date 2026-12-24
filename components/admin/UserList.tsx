import Title from "@/components/ui/Title";
import { formatTime } from "@/lib/format";
import type { AdminUser } from "@/types";

const day = (time: string) => formatTime(time).split(",")[0];

function plan(endsAt: string | null) {
  if (!endsAt) return "Free";
  const active = new Date(endsAt).getTime() > Date.now();
  return `${active ? "Premium until" : "Expired on"} ${day(endsAt)}`;
}

export default function UserList({ users }: { users: AdminUser[] }) {
  const today = users.reduce((sum, user) => sum + user.today, 0);
  const total = users.reduce((sum, user) => sum + user.total, 0);

  return (
    <section aria-label="Users" className="flex flex-col gap-4">
      <Title
        title="Users"
        text={`${users.length} ${users.length === 1 ? "user" : "users"}. Posters made: ${today} in 24 hours, ${total} in total.`}
      />
      <ul>
        {users.map((user) => (
          <li
            key={user.id}
            className="flex items-center gap-3 border-b border-line py-2.5 text-sm"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{user.email}</p>
              <p className="text-[0.8125rem] text-soft">
                Joined {day(user.joinedAt)}. {plan(user.endsAt)}
              </p>
            </div>
            <p className="shrink-0 text-right text-[0.8125rem] text-soft">
              <span className="block text-sm font-semibold text-ink">
                {user.today} today
              </span>
              {user.total} in total
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
