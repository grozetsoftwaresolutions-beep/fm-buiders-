# Owner guide

## Company and website content

1. Sign in at `/admin/login` and open **Company settings**.
2. Enter verified business details. The logo and founder image default to the supplied brochure artwork. To replace either, upload and approve the new file in **Media library**, then select it in Company settings.
3. Save a draft if the company details are still under review. Select the approval checkbox and **Publish settings** when ready.
4. Use **Content** for pages, services, projects, vacancies, articles, categories, testimonials, FAQs and legal text. Preview before publishing. Put the photo intended as the cover first in its gallery list.
5. Publish a category before assigning it to an article. Upload only files you have permission to use. Record publication permission for projects and testimonials. Keep customer names and exact home addresses out of public records.
6. Use the fixed page slugs `home`, `about`, `contact`, `joint-venture`, `referral`; the fixed legal slugs are `privacy`, `terms`, `estimate-disclaimer`. Review the public page after each publication.

## Enquiries and rates

Open **Enquiries** to find a customer by name, phone, or locality. The enquiry shows the submitted requirements, follow-up, notes and status. Calculator-linked enquiries retain the original area, package, rate, estimate and version. Export filtered CSVs only when operationally necessary and handle them as private data.

Open **Construction Calculator Rates** and choose a package family. Add approved names, rates in rupees per square foot or fixed fees, effective dates (India time), and reviewed scope terms. Add construction extras, tax treatment and eligible packages in the rate form. Advanced comparison and allocation rules accept structured JSON. For example, a comparison row uses keys `id`, `group`, and `name`. A package’s specification cells map row IDs to description text. Tax percentages and phase shares use basis points in advanced rules. Money in advanced rules is integer paise.

For the public construction report, add duration and optional schedule shares in **Comparison rows and phase rules**. Schedule shares use `scheduleBps` on each phase and must total 10,000. Set approved material allowances with `name`, `unit` and `quantityPer100Sqft` as a decimal string. Allowances are applied to the billable floor area. To offer parking in the site step, add an area-priced extra and set its area type to parking.

Save a draft, run **Preview Estimate**, and compare the result against the engineer’s calculation. Confirm all approvals before selecting **Publish Rates**. Open the public pricing page and calculator to verify the new effective catalog. Clone the previous version to restore earlier prices as a new version. Use **Suspend Rates** to stop new calculations under an affected version.

## Staff and maintenance

Assign the minimum role in **Team & access**. Share a new invitation code privately with the verified recipient. Revoke sessions when privileges change. Review **Audit log** and the dashboard notification count. Coordinate media cleanup, retention, backup restore drills and incident contacts with the deployment operator.
