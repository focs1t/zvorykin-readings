-- Many reviewers per direction (section)

create table if not exists direction_reviewers
(
    direction_id bigint not null references directions(id) on delete cascade,
    reviewer_id  bigint not null references users(id) on delete restrict,
    primary key (direction_id, reviewer_id)
);

-- Migrate existing single reviewer_id (if present) into join table.
insert into direction_reviewers(direction_id, reviewer_id)
select d.id, d.reviewer_id
from directions d
where d.reviewer_id is not null
on conflict do nothing;

-- Drop old FK column (single reviewer per direction).
alter table directions drop column if exists reviewer_id;

