"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Save } from "lucide-react";
import { useForm } from "react-hook-form";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ImageUpload } from "@/components/shared/image-upload";
import { SectionCard } from "@/components/shared/page-header";
import { ErrorState, LoadingBlock } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getCustomerProfile, updateCustomerProfile } from "@/lib/api";
import { getErrorMessage } from "@/lib/api/http";
import { useAuth } from "@/lib/auth/session";
import { profileSchema, type ProfileValues } from "@/lib/validation";
import type { UploadedAsset } from "@/types/api";

export function CustomerProfileForm() {
  const queryClient = useQueryClient();
  const { refresh } = useAuth();
  const [avatar, setAvatar] = useState<UploadedAsset | null>(null);
  const [avatarTouched, setAvatarTouched] = useState(false);

  const query = useQuery({
    queryKey: ["customer", "profile"],
    queryFn: getCustomerProfile,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "", phone: "" },
  });

  useEffect(() => {
    if (query.data?.profile) {
      reset({ name: query.data.profile.name, phone: query.data.profile.phone ?? "" });
    }
  }, [query.data, reset]);

  const onSubmit = async (values: ProfileValues) => {
    try {
      const payload: { name?: string; phone?: string; imageUrl?: string; imagePublicId?: string } = {};
      const profile = query.data?.profile;
      if (!profile || values.name.trim() !== profile.name) payload.name = values.name.trim();
      if ((values.phone.trim() || null) !== (profile?.phone ?? null)) payload.phone = values.phone.trim();
      if (avatarTouched) {
        if (avatar) {
          payload.imageUrl = avatar.url;
          payload.imagePublicId = avatar.publicId;
        } else {
          toast.error("Upload a new profile image to replace the current one.");
          return;
        }
      }
      if (Object.keys(payload).length === 0) {
        toast.info("Nothing to update — change a field first.");
        return;
      }
      await updateCustomerProfile(payload);
      toast.success("Profile updated");
      setAvatarTouched(false);
      setAvatar(null);
      await query.refetch();
      await queryClient.invalidateQueries({ queryKey: ["customer"] });
      await refresh();
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update your profile."));
    }
  };

  if (query.isPending) return <LoadingBlock rows={3} />;
  if (query.isError) {
    return (
      <ErrorState error={query.error} onRetry={() => void query.refetch()} title="Profile could not be loaded" />
    );
  }

  const profile = query.data.profile;
  const currentImage = avatar
    ? avatar.url
    : profile.image;

  return (
    <SectionCard title="Personal information" description="Update your name, phone number and profile photo.">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-[1fr_220px]">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="profile-name">Full name</Label>
              <Input
                id="profile-name"
                autoComplete="name"
                aria-invalid={Boolean(errors.name)}
                className="h-10 border-input bg-white"
                {...register("name")}
              />
              {errors.name && <p className="text-sm text-error">{errors.name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profile-phone">Phone number</Label>
              <Input
                id="profile-phone"
                type="tel"
                autoComplete="tel"
                aria-invalid={Boolean(errors.phone)}
                className="h-10 border-input bg-white"
                {...register("phone")}
              />
              {errors.phone && <p className="text-sm text-error">{errors.phone.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profile-email">Email address</Label>
              <Input
                id="profile-email"
                type="email"
                value={profile.email}
                readOnly
                disabled
                className="h-10 border-input bg-limestone/60 text-muted-foreground"
              />
              <p className="text-xs text-muted-foreground">
                Email address and role are managed by LOOPWISE and cannot be edited here.
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            {currentImage && (
              <div className="mb-2">
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">Current photo</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentImage}
                  alt={`Profile photo of ${profile.name}`}
                  className="size-24 rounded-2xl border border-border object-cover"
                />
              </div>
            )}
            <ImageUpload
              purpose="PROFILE_IMAGE"
              label={currentImage ? "Replace profile photo" : "Upload profile photo"}
              description="JPEG, PNG or WebP · up to 5 MB"
              value={avatar}
              onChange={(asset) => {
                setAvatar(asset);
                setAvatarTouched(true);
              }}
            />
          </div>
        </div>

        <Button
          type="submit"
          disabled={isSubmitting || (!isDirty && !avatarTouched)}
          className="bg-forest text-limestone hover:bg-[#1e4a3f]"
        >
          {isSubmitting ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-4" aria-hidden="true" />
          )}
          {isSubmitting ? "Saving…" : "Save changes"}
        </Button>
      </form>
    </SectionCard>
  );
}
