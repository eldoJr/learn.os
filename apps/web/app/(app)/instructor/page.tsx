"use client";

import Link from "next/link";
import { buttonClass } from "@/components/button-class";
import { Icon } from "@/components/icons";
import { allLessons, COURSES } from "@/lib/mock";
import { useAuth } from "@/lib/auth";

// Sample rows until the instructor API exists.
const ROWS = COURSES.slice(0, 3).map((c, i) => ({ course: c, status: i === 2 ? "Draft" : "Published", revenue: c.students }));

export default function InstructorPage() {
  const { user } = useAuth();
  if (user && user.role === "STUDENT") {
    return (
      <div className="rounded-2xl bg-surface p-lv11 text-center text-sm text-ink-sub shadow-card">
        Instructor tools are available to instructor accounts.
      </div>
    );
  }
  const students = ROWS.reduce((n, r) => n + r.course.students, 0);

  return (
    <div className="flex flex-col gap-lv8">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My courses</h1>
          <p className="mt-lv2 text-sm text-ink-sub">Manage what you teach and see who is learning.</p>
        </div>
        <Link href="/instructor/new" className={buttonClass("contained")}>
          <Icon name="plus" size={14} />
          New course
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-lv6">
        {[
          ["Students", students.toLocaleString()],
          ["Courses", ROWS.length],
          ["Avg. rating", (ROWS.reduce((n, r) => n + r.course.rating, 0) / ROWS.length).toFixed(1)],
        ].map(([l, v]) => (
          <div key={l} className="rounded-2xl bg-surface p-lv7 shadow-card">
            <p className="text-xl font-bold leading-none">{v}</p>
            <p className="mt-lv3 text-xs text-ink-sub">{l}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl bg-surface shadow-card">
        <table className="w-full min-w-[32rem] border-separate border-spacing-0 text-left text-sm">
          <thead className="bg-tint-2 text-ink">
            <tr>
              <th scope="col" className="px-lv6 py-lv5 font-bold">Course</th>
              <th scope="col" className="px-lv6 py-lv5 font-bold">Lessons</th>
              <th scope="col" className="px-lv6 py-lv5 font-bold">Students</th>
              <th scope="col" className="px-lv6 py-lv5 font-bold">Status</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(({ course, status }) => (
              <tr key={course.slug}>
                <td className="border-t border-line px-lv6 py-lv5 font-bold">{course.title}</td>
                <td className="border-t border-line px-lv6 py-lv5 text-ink-sub">{allLessons(course).length}</td>
                <td className="border-t border-line px-lv6 py-lv5 text-ink-sub">{course.students.toLocaleString()}</td>
                <td className="border-t border-line px-lv6 py-lv5">
                  <span className={`rounded-full px-lv4 py-px text-xs font-bold ${status === "Published" ? "bg-accent-soft text-accent-text" : "bg-tint-2 text-ink-sub"}`}>
                    {status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
