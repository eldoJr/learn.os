# LearnOS API reference

Base URL `http://localhost:4000`. JSON in and out. Errors: `{ "error": string, "details"?: any }`.
Auth: `Authorization: Bearer <accessToken>` (15 min). The refresh token lives in an httpOnly cookie, so call `/api/auth/*` with `credentials: "include"`.
Roles: STUDENT, INSTRUCTOR, ADMIN. "Owner" means the course's instructor or an admin.

## Auth
| Method | Path | Notes |
|---|---|---|
| POST | /api/auth/register | `{name,email,password,role?: STUDENT\|INSTRUCTOR}` returns `{accessToken,user}` |
| POST | /api/auth/login | `{email,password}` returns `{accessToken,user}` |
| POST | /api/auth/refresh | cookie only; returns a new `{accessToken,user}` and rotates the cookie |
| POST | /api/auth/logout | 204 |
| GET | /api/auth/me | `{user}` |

## Catalog (public)
| GET | /api/categories | |
| GET | /api/courses | `?q&category(slug)&level&page&limit` returns `{items,total,page,limit}` |
| GET | /api/courses/:slug | course + sections + lesson stubs, plus `enrolled`, `canEdit`. Drafts only for the owner |

## Instructor: courses and curriculum
| GET | /api/courses/mine | |
| POST | /api/courses | `{title,summary,description,level?,categoryId?,thumbnailUrl?}` |
| PATCH / DELETE | /api/courses/:id | |
| POST | /api/courses/:id/publish, /unpublish | publish needs at least 1 lesson |
| GET | /api/courses/:id/students | enrolled students with progress % |
| POST | /api/courses/:id/sections | `{title}` |
| PATCH / DELETE | /api/sections/:id | |
| PUT | /api/courses/:id/sections/order | `{ids}` must list every section |
| POST | /api/sections/:id/lessons | `{title,type: VIDEO\|TEXT\|FILE,content?,fileUrl?,durationSeconds?,transcript?,isPreview?}` |
| PATCH / DELETE | /api/lessons/:id | |
| PUT | /api/sections/:id/lessons/order | `{ids}` |
| POST | /api/lessons/:id/video/upload-url | `{filename,contentType}` returns `{uploadUrl,path,method:"PUT",headers}`. The browser PUTs the file to `uploadUrl` with those headers |
| GET | /api/lessons/:id | learning view with `videoUrl` (signed, 1h) and `progress`. Needs owner, enrollment, or a preview lesson |

## Student: learning
| POST / DELETE | /api/courses/:id/enroll | |
| GET | /api/me/enrollments | courses with `percent`, `nextLesson`, `completedAt` |
| GET | /api/courses/:id/progress | per-lesson progress |
| PUT | /api/lessons/:id/progress | `{completed?,positionSeconds?}` returns course progress and `complete` |

A course is complete when every lesson is done and every published quiz has a passing attempt. The certificate is issued automatically at that moment.

## Quizzes
| POST | /api/courses/:id/quizzes | `{title,passingScore?,lessonId?,questions?[]}`. Question: `{type,text,explanation?,options:[{text,isCorrect}]}` |
| GET | /api/courses/:id/quizzes | owner: all. Student: published, with `bestScore`, `passed` |
| GET | /api/quizzes/:id | student view hides answers |
| PATCH / DELETE | /api/quizzes/:id | `{title,passingScore,lessonId,published}` |
| PUT | /api/quizzes/:id/questions | `{questions}` replaces all |
| POST | /api/quizzes/:id/attempts | `{answers:{[questionId]:[optionId]}}` returns `{score,passed,results[],courseComplete}` |
| GET | /api/quizzes/:id/attempts | own attempts; owner sees all |

## Assignments
| POST | /api/courses/:id/assignments | `{title,description,dueAt?,maxPoints?,published?}` |
| GET | /api/courses/:id/assignments | owner: all with counts. Student: published with own `submission` |
| PATCH / DELETE | /api/assignments/:id | |
| POST | /api/assignments/:id/submission/upload-url | `{filename}` returns a signed upload; send the `path` as `filePath` below |
| PUT | /api/assignments/:id/submission | `{text?,filePath?}`; locked after grading |
| GET | /api/assignments/:id/submissions | owner; includes `late`, `fileDownloadUrl` |
| PUT | /api/submissions/:id/grade | `{grade,feedback?}` |

## Certificates
| GET | /api/me/certificates | |
| GET | /api/certificates/:code | public verification |
| GET | /api/certificates/:code/pdf | public PDF |

## AI (auth required, 30 requests per hour per user, 503 if `NVIDIA_API_KEY` is unset)
| POST | /api/ai/lessons/:id/quiz | owner. `{count?,difficulty?,save?,title?}`. Returns draft `{questions}`, or with `save:true` an unpublished quiz (201) |
| POST | /api/ai/lessons/:id/summary | owner or enrolled. Cached on the lesson; `?refresh=1` for the owner |
| POST | /api/ai/courses/:id/summary | same, for the whole course |
| GET | /api/ai/recommendations | `{source: ai\|popular\|none, items:[{course,reason}]}`, cached 1h per user |

## Profile
| PATCH | /api/auth/me | `{name?,bio?,avatarUrl?}` |
| POST | /api/auth/password | `{currentPassword,newPassword}`; signs out other sessions and returns a new `{accessToken,user}` |

## Admin (role ADMIN)
| GET | /api/admin/stats | counts of users, courses, enrollments, certificates |
| GET | /api/admin/users | `?q&role&page&limit` |
| PATCH | /api/admin/users/:id/role | `{role}`; cannot change your own |
| POST | /api/admin/courses/:id/archive | removes the course from the catalog |

## Health
| GET | /health | liveness |
| GET | /health/ready | checks the database |
