import {
  createServerFn,
} from "@tanstack/react-start";

import {
  z,
} from "zod";

import {
  requireSupabaseAuth,
} from "@/integrations/supabase/auth-middleware";

export interface WorkshopStatus {
  isOpen: boolean;
  updatedAt: string | null;
  updatedBy: string | null;
  updatedByName: string | null;
}

const updateWorkshopSchema =
  z.object({
    isOpen:
      z.boolean(),
  });

async function getProfileName(
  admin:
    any,

  userId:
    | string
    | null
    | undefined,
) {
  if (
    !userId
  ) {
    return null;
  }

  const {
    data:
      profile,

    error,
  } =
    await admin
      .from(
        "profiles",
      )
      .select(
        "name",
      )
      .eq(
        "id",
        userId,
      )
      .maybeSingle();

  if (
    error
  ) {
    console.error(
      "[workshop] Failed to load profile name",
      error,
    );

    return null;
  }

  return (
    profile?.name ??
    null
  );
}

export const getWorkshopStatus =
  createServerFn({
    method:
      "GET",
  })
    .middleware([
      requireSupabaseAuth,
    ])
    .handler(
      async () => {
        const {
          supabaseAdmin,
        } =
          await import(
            "@/integrations/supabase/client.server"
          );

        const admin =
          supabaseAdmin as any;

        const {
          data:
            status,

          error,
        } =
          await admin
            .from(
              "workshop_status",
            )
            .select(
              "is_open, updated_at, updated_by",
            )
            .eq(
              "id",
              1,
            )
            .maybeSingle();

        if (
          error
        ) {
          throw new Error(
            "Unable to load workshop status.",
          );
        }

        const updatedByName =
          await getProfileName(
            admin,
            status?.updated_by,
          );

        return {
          isOpen:
            status?.is_open ??
            true,

          updatedAt:
            status?.updated_at ??
            null,

          updatedBy:
            status?.updated_by ??
            null,

          updatedByName,
        } satisfies WorkshopStatus;
      },
    );

export const setWorkshopStatus =
  createServerFn({
    method:
      "POST",
  })
    .middleware([
      requireSupabaseAuth,
    ])
    .validator(
      updateWorkshopSchema,
    )
    .handler(
      async ({
        data,
        context,
      }) => {
        const {
          supabaseAdmin,
        } =
          await import(
            "@/integrations/supabase/client.server"
          );

        const admin =
          supabaseAdmin as any;

        const {
          data:
            current,

          error:
            currentError,
        } =
          await admin
            .from(
              "workshop_status",
            )
            .select(
              "is_open, updated_at, updated_by",
            )
            .eq(
              "id",
              1,
            )
            .maybeSingle();

        if (
          currentError
        ) {
          throw new Error(
            "Unable to read workshop status.",
          );
        }

        const previousOpen =
          current?.is_open ??
          true;

        if (
          previousOpen ===
          data.isOpen
        ) {
          const updatedByName =
            await getProfileName(
              admin,
              current?.updated_by,
            );

          return {
            isOpen:
              previousOpen,

            changed:
              false,

            pushesSent:
              0,

            updatedAt:
              current?.updated_at ??
              null,

            updatedBy:
              current?.updated_by ??
              null,

            updatedByName,
          };
        }

        const actorName =
          (
            await getProfileName(
              admin,
              context.userId,
            )
          ) ??
          "A team member";

        const now =
          new Date()
            .toISOString();

        const {
          error:
            updateError,
        } =
          await admin
            .from(
              "workshop_status",
            )
            .upsert(
              {
                id:
                  1,

                is_open:
                  data.isOpen,

                updated_at:
                  now,

                updated_by:
                  context.userId,
              },

              {
                onConflict:
                  "id",
              },
            );

        if (
          updateError
        ) {
          throw new Error(
            "Unable to change workshop status.",
          );
        }

        let pushesSent =
          0;

        // Only a Closed -> Open transition announces the workshop opening.
        if (data.isOpen) {
          try {
            const recipientIds = new Set<string>();
            const pageSize = 1000;
            for (let offset = 0; ; offset += pageSize) {
              const { data: profiles, error } = await admin
                .from("profiles")
                .select("id")
                .order("id")
                .range(offset, offset + pageSize - 1);
              if (error) throw new Error("Unable to load workshop notification audience.");
              const rows = (profiles ?? []) as { id: string }[];
              for (const profile of rows) recipientIds.add(profile.id);
              if (rows.length < pageSize) break;
            }

            if (recipientIds.size > 0) {
              const { sendPushToUsers } = await import("./push.server");
              pushesSent = await sendPushToUsers([...recipientIds], {
                title: "Workshop opened",
                body: `${actorName} opened the workshop.`,
                url: "/meetings",
                tag: "workshop-opened",
              });
            }
          } catch (pushError) {
            console.error("[workshop] Failed to send workshop opening notification", pushError);
          }
        }

        return {
          isOpen:
            data.isOpen,

          changed:
            true,

          pushesSent,

          updatedAt:
            now,

          updatedBy:
            context.userId,

          updatedByName:
            actorName,
        };
      },
    );