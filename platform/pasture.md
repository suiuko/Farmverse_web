# North Wyke plate meter extracts

Derived from two Rothamsted Research deposits under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [source paths and SHA-256](sources.json). Rebuild with `farmverse.weave_field.extract`.

- Jones A., Sepulveda M. R., Powe C., Grice P. L., Irisarri G., Griffith B., Wyeness A. and Harris P. (2024). [Long-term monitoring of pasture dry matter production across fields with different pasture types, as assessed by rising plate meter](https://doi.org/10.23637/ihvddnpp). `stock.csv` retains field, ISO date and kg DM/ha from 1,656 summary measurements. Dates were parsed day first. The measurements include management, grazing and cutting.
- Yan J., Ye H., Grice P. L., Beaumont D., Darch T. and Hodge J. (2024). [Spatial Variation in the Integrated Assessment of Pasture Dynamics and Soil Health on the North Wyke Farm Platform](https://doi.org/10.23637/5lshwdg7). `points.csv` joins seven fields by field and sample, normalising nonbreaking spaces. Latitude and longitude are degrees. The last column is cone resistance at 10 cm in kPa. Blanks denote unavailable measurements. A pressure reading does not determine wheel friction.

Locations and rising-plate measurements support scenario bounds. Projecting those bounds onto another field is an explicit simulation assumption. Historical records do not describe current farm operations.
