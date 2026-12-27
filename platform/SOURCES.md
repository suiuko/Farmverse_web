# FarmVerse · 地图来源和边界

十个场景只覆盖国土网格内的局部区域。每个地点的坐标系为 EPSG:27700，单位米。加回 twin.json 的 origin_m 可将仿真坐标还原到东距、北距、ODN 高程。原始网格以西南角样本中心为起点，场景内正 X 朝东，正 Y 朝北，正 Z 朝上。

* 地形和第一回波来自英国环境署 1 米激光雷达合成产品。英国农村支付局 2024 年英格兰作物图用于粗粒度植被分类。部分草地可能休耕。草地面积不能直接解释成正在放牧的面积。十处核心样区都采用 extent 下的扩展区域。保留早期实验网格，第三版扩展八处，另外两处沿用第二版的扩展范围。原始请求及 SHA-256 见各自 manifest.json。
* **openmap** 是 OS OpenMap – Local 建筑、道路、林地和水系的裁剪结果。原始 ID 和类型可追溯。建筑优先采用此轮廓，有重合的 OSM 建筑会抑制。建筑高度用轮廓内第一回波与地面差的第 82 百分位估计，异常或缺测采用 4.5 米。屋顶、墙面和色彩是示意。
* **osm** 是独立的 OpenStreetMap 摘录。包括土地用途、建成区、道路、屏障、开口和水系。道路中心线优先采用 OSM，OS 线段去除 OSM 中心线三米缓冲区内的重复部分。门的位置取自地图节点，宽度、方向以及开闭状态可能是假设。网格边界未添加围栏。符号缺失不表示实地无遮挡或存在路权。节点、路径、关系分别以 n、w、r 开头。
* **ukfields** 取自 Samuel Bancroft 与 Jake Wilkins 的 [UKFields v1.0.0](https://doi.org/10.5281/zenodo.11110206)，使用卫星影像自动分割。保留 ID，裁剪和厘米取整。候选轮廓与 OSM 土地面分别显示，两者可能重叠，不可相加作为独立田块数。edges 保留窗口内原始边线，排除裁剪产生的边界。
* 大型上游文件不随项目分发。三个来源保留各自独立的 GeoJSON 集合，均标明 British National Grid 投影，使用支持投影 GeoJSON 的 GIS 读取。sources.json 记录下载地址、文件指纹和时间信息。twin.json 的 features 记录融合后的图元、来源和尺寸假设。OSM 派生地图数据库同样适用 ODbL 1.0。

## 第三版的推定几何和生态输入

* 道路网络保存在各场景的 `twin_roads.json`。去重后，OS 道路断点在距同层 OSM 道路约 3 米且方向对齐时延长接合，元数据保留对应道路 ID。按高度层用 5 厘米网格处理相交线，节点的坐标相对于场景原点。网络含步道，没有验证转弯半径或合法通行。行人门、跨栏台阶和防畜格栅都不能默认视作机动车入口。
* 仅当候选地块内缩 2 米后至少 75% 的面积且至少 900 个格点为同一作物时才补全未分类内点，后续地图覆盖优先。仅在 UKFields 原始边线上、激光雷达相对高度 1.1 至 6 米、横断面连续支持至少 6 米的位置添加木本植被带。排除已知道路、建筑、水体、开口和屏障周围。它们仅供显示，没有作为已核实围栏加入碰撞。屋顶轮廓、窗户、屋面板、立面和门洞是视觉细节，建筑碰撞保持闭合。
* 2025 年背景气象来自 [Open-Meteo](https://open-meteo.com/en/docs/historical-weather-api) 的 ERA5-Seamless。以 GMT 每天一行，按站点选择格网并重排字段。地表含水量用于水量模型初始化，后续按降雨、排水、蒸散、径流演化。即时天气用于渲染和湿滑情景，不重写历史记录。气象格网、情景作物历与收割日期没有逐田实测。轮牧按卫星候选地块划分，未覆盖部分分区为假设。
* 设备来自项目模型库。Go2、G1 的来源、版权和许可见 assets/robots。上机前需另行校准质量、关节、相机以及工具参数。工具不施加取土、割草或药液作用力。

## Credits

Weather data by [Open-Meteo](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). ERA5-Seamless includes modified Copernicus Climate Change Service information (2025), provided by ECMWF. Values are selected by grid location and assembled in columns for daily simulations. Neither the European Commission nor ECMWF is responsible for any use that may be made of the data.


© Environment Agency copyright and/or database right 2022. All rights reserved. © Rural Payments Agency copyright and/or database right 2024. All rights reserved. Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Contains OS data © Crown copyright and database right 2026. [OS OpenMap – Local](https://docs.os.uk/os-downloads/products/maps-and-imagery-portfolio/os-openmap-local/os-openmap-local-technical-specification).

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). UKFields © Bancroft & Wilkins (2024), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Building geometry, seasonal vegetation, synthetic animals, lighting, approximate soil material and vehicle placement are for simulation.

Grass scenarios use summary parameters from Jones et al. (2024), [North Wyke dry matter measurements](https://doi.org/10.23637/ihvddnpp), CC BY 4.0. The parameters have been converted to scenario inputs and extrapolated to other areas. They do not measure tyre friction. Open asset attributions and upstream links are included with the downloads.
