# Hold / Space planner
An independent pre-sales concept by Dixit Parmar for Casegoods' Hold Shelf. This is not an official Casegoods tool or a manufacturer-approved configurator.

## Run locally
```sh
python3 -m http.server 8080
# Open http://localhost:8080/hold-fit/ (from parent directory)
node hold-fit/test-model.mjs
```

## Commercial hypothesis
The public product page routes customers to an enquiry. A buyer who enters their own measurements can compare standard widths, reserve an access zone, inspect the actual geometry, and prepare a reusable, shareable brief with the chosen configuration. A qualified pilot could compare complete initial enquiries, clarification messages per enquiry, and time to first quote before versus after integration. No measured uplift is claimed.

## Sources
- Product: https://casegoods.in/collections/furniture/products/hold-shelf
- Spec sheet: https://casegoods.in/cdn/shop/files/221110_HoldShelf_SpecSheet.pdf?v=16568477020962311958
- Standard low configurations: 1174, 1544, 1914 mm widths; 900 mm height, 384 mm depth. Widest model is listed as 2284 mm on the page and 2294 mm in the PDF; the tool uses 2294 mm to avoid overstating usable clearance, flags the discrepancy, and excludes that model from automatic recommendation.
- Use the customer-entered clear wall and floor envelope, entered side/front allowance, and an optional full-height reserved wall strip. 20 mm rear allowance is a planning assumption, not a manufacturer requirement.
- The geometry is an original illustrative Three.js scene (not CAD or product photography), with measured 2D alternatives. All assets are local. No data submission, analytics, tracking, payment or live inventory. The email action opens a draft for the user; nothing is sent automatically.
- Final feasibility, finish, pricing, capacity, stock, freight, anchoring, installation and accessibility must be checked by Casegoods. No installation or safety approval is implied.

## Production pilot
Review dimensions and exact finish/bay configurations with Casegoods; verify accuracy against official CAD; integrate the enquiry brief into existing workflow; instrument conversion and qualification metrics only with consent.
